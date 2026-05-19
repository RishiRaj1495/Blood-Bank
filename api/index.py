"""
Blood Bank Management System - Flask API
Deployed as Vercel serverless function
"""

import os
import json
import uuid
import datetime
import hashlib
import hmac
from functools import wraps

import bcrypt
import jwt
from flask import Flask, request, jsonify, make_response
from flask_cors import CORS
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
import firebase_admin
from firebase_admin import credentials, firestore
import resend

# ── App Setup ──────────────────────────────────────────────────────────────────
app = Flask(__name__)
app.config["SECRET_KEY"] = os.environ.get("FLASK_SECRET_KEY", "change-me-in-prod")

# CORS: allow the Vercel frontend origin
CORS(app, supports_credentials=True, origins=[
    os.environ.get("FRONTEND_URL", "http://localhost:5173"),
    "https://*.vercel.app",
])

# Rate limiter (in-memory for dev; use Redis in prod)
limiter = Limiter(
    get_remote_address,
    app=app,
    default_limits=["200 per day", "50 per hour"],
    storage_uri="memory://",
)

# ── Firebase Init ──────────────────────────────────────────────────────────────
_firebase_initialized = False

def get_db():
    global _firebase_initialized
    if not _firebase_initialized:
        service_account_json = os.environ.get("FIREBASE_SERVICE_ACCOUNT_JSON")
        if service_account_json:
            sa = json.loads(service_account_json)
            cred = credentials.Certificate(sa)
        else:
            # Local dev: path to service account file
            sa_path = os.environ.get("FIREBASE_SERVICE_ACCOUNT_PATH", "serviceAccount.json")
            cred = credentials.Certificate(sa_path)
        if not firebase_admin._apps:
            firebase_admin.initialize_app(cred)
        _firebase_initialized = True
    return firestore.client()


# ── Email (Resend) ─────────────────────────────────────────────────────────────
def send_verification_email(to_email: str, token: str):
    resend.api_key = os.environ.get("RESEND_API_KEY", "")
    frontend_url = os.environ.get("FRONTEND_URL", "http://localhost:5173")
    verify_url = f"{frontend_url}/verify-email?token={token}"
    try:
        resend.Emails.send({
            "from": os.environ.get("EMAIL_FROM", "noreply@bloodbank.app"),
            "to": to_email,
            "subject": "Verify your Blood Bank account",
            "html": f"""
            <div style="font-family:sans-serif;max-width:480px;margin:auto">
              <h2 style="color:#dc2626">🩸 Blood Bank</h2>
              <p>Welcome! Please verify your email address to activate your account.</p>
              <a href="{verify_url}"
                 style="display:inline-block;background:#dc2626;color:#fff;
                        padding:12px 24px;border-radius:6px;text-decoration:none;margin:16px 0">
                Verify Email
              </a>
              <p style="color:#888;font-size:12px">Link expires in 24 hours.</p>
            </div>
            """,
        })
    except Exception as e:
        app.logger.error(f"Email send failed: {e}")


# ── JWT Helpers ────────────────────────────────────────────────────────────────
ACCESS_TTL  = datetime.timedelta(minutes=15)
REFRESH_TTL = datetime.timedelta(days=7)
SECRET      = lambda: os.environ.get("JWT_SECRET", "jwt-secret-change-me")

def _make_token(payload: dict, ttl: datetime.timedelta) -> str:
    payload = {**payload, "exp": datetime.datetime.utcnow() + ttl, "iat": datetime.datetime.utcnow()}
    return jwt.encode(payload, SECRET(), algorithm="HS256")

def make_access_token(user_id: str, role: str) -> str:
    return _make_token({"sub": user_id, "role": role, "type": "access"}, ACCESS_TTL)

def make_refresh_token(user_id: str) -> str:
    return _make_token({"sub": user_id, "type": "refresh"}, REFRESH_TTL)

def decode_token(token: str) -> dict:
    return jwt.decode(token, SECRET(), algorithms=["HS256"])

def make_email_verify_token(user_id: str) -> str:
    return _make_token({"sub": user_id, "type": "email_verify"}, datetime.timedelta(hours=24))


# ── Auth Decorator ─────────────────────────────────────────────────────────────
def require_auth(roles=None):
    """Decorator: validates access_token cookie and optionally checks role."""
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            token = request.cookies.get("access_token")
            if not token:
                # Also accept Bearer header for dev/testing
                auth_header = request.headers.get("Authorization", "")
                if auth_header.startswith("Bearer "):
                    token = auth_header.split(" ", 1)[1]
            if not token:
                return jsonify({"error": "Authentication required"}), 401
            try:
                payload = decode_token(token)
                if payload.get("type") != "access":
                    raise ValueError("Wrong token type")
            except jwt.ExpiredSignatureError:
                return jsonify({"error": "Token expired"}), 401
            except Exception:
                return jsonify({"error": "Invalid token"}), 401
            if roles and payload.get("role") not in roles:
                return jsonify({"error": "Insufficient permissions"}), 403
            request.user_id = payload["sub"]
            request.user_role = payload.get("role")
            return fn(*args, **kwargs)
        return wrapper
    return decorator


# ── Cookie Helper ──────────────────────────────────────────────────────────────
def _set_cookies(response, access_token: str, refresh_token: str):
    is_prod = os.environ.get("FLASK_ENV", "development") == "production"
    kw = dict(httponly=True, samesite="None" if is_prod else "Lax", secure=is_prod)
    response.set_cookie("access_token",  access_token,  max_age=int(ACCESS_TTL.total_seconds()),  path="/", **kw)
    response.set_cookie("refresh_token", refresh_token, max_age=int(REFRESH_TTL.total_seconds()), path="/api/auth/refresh", **kw)
    return response


# ═══════════════════════════════════════════════════════════════════════════════
# AUTH ROUTES
# ═══════════════════════════════════════════════════════════════════════════════

@app.route("/api/auth/register", methods=["POST"])
@limiter.limit("10 per hour")
def register():
    data = request.get_json(silent=True) or {}
    email    = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    role     = (data.get("role") or "DONOR").upper()
    full_name = (data.get("fullName") or "").strip()

    # Validation
    errors = {}
    if not email or "@" not in email:
        errors["email"] = "Valid email required"
    if len(password) < 8:
        errors["password"] = "Password must be at least 8 characters"
    if role not in ("DONOR", "RECIPIENT"):
        errors["role"] = "Role must be DONOR or RECIPIENT"
    if not full_name:
        errors["fullName"] = "Full name required"
    if errors:
        return jsonify({"errors": errors}), 422

    db = get_db()
    # Check duplicate
    existing = db.collection("users").where("email", "==", email).limit(1).get()
    if existing:
        return jsonify({"errors": {"email": "Email already registered"}}), 409

    user_id     = str(uuid.uuid4())
    pw_hash     = bcrypt.hashpw(password.encode(), bcrypt.gensalt(rounds=12)).decode()
    verify_tok  = make_email_verify_token(user_id)

    # Write user
    db.collection("users").document(user_id).set({
        "email": email,
        "passwordHash": pw_hash,
        "role": role,
        "isVerified": False,
        "refreshToken": None,
        "failedLoginAttempts": 0,
        "lockedUntil": None,
        "createdAt": firestore.SERVER_TIMESTAMP,
    })
    # Write profile
    db.collection("profiles").document(user_id).set({
        "fullName": full_name,
        "bloodGroup": data.get("bloodGroup") or "",
        "phone": data.get("phone") or "",
        "dateOfBirth": data.get("dateOfBirth") or "",
        "address": data.get("address") or "",
        "lastDonated": None,
        "userId": user_id,
    })

    send_verification_email(email, verify_tok)
    return jsonify({"message": "Registered! Please check your email to verify."}), 201


@app.route("/api/auth/login", methods=["POST"])
@limiter.limit("10 per 15 minutes")
def login():
    data     = request.get_json(silent=True) or {}
    email    = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or not password:
        return jsonify({"error": "Email and password required"}), 422

    db   = get_db()
    docs = db.collection("users").where("email", "==", email).limit(1).get()
    if not docs:
        return jsonify({"error": "Invalid credentials"}), 401

    doc     = docs[0]
    user    = doc.to_dict()
    user_id = doc.id

    # Lockout check
    locked_until = user.get("lockedUntil")
    if locked_until:
        if isinstance(locked_until, datetime.datetime):
            if locked_until.replace(tzinfo=None) > datetime.datetime.utcnow():
                return jsonify({"error": "Account locked. Try again later."}), 403

    if not user.get("isVerified"):
        return jsonify({"error": "Please verify your email first"}), 403

    # Password check
    try:
        match = bcrypt.checkpw(password.encode(), user["passwordHash"].encode())
    except Exception:
        match = False

    if not match:
        attempts = user.get("failedLoginAttempts", 0) + 1
        update   = {"failedLoginAttempts": attempts}
        if attempts >= 5:
            update["lockedUntil"] = datetime.datetime.utcnow() + datetime.timedelta(minutes=30)
        db.collection("users").document(user_id).update(update)
        return jsonify({"error": "Invalid credentials"}), 401

    # Success – reset attempts
    role          = user.get("role", "DONOR")
    access_token  = make_access_token(user_id, role)
    refresh_token = make_refresh_token(user_id)

    db.collection("users").document(user_id).update({
        "refreshToken": refresh_token,
        "failedLoginAttempts": 0,
        "lockedUntil": None,
    })

    profile_doc = db.collection("profiles").document(user_id).get()
    profile     = profile_doc.to_dict() if profile_doc.exists else {}

    resp = make_response(jsonify({
        "user": {
            "id": user_id,
            "email": user["email"],
            "role": role,
            "fullName": profile.get("fullName", ""),
            "bloodGroup": profile.get("bloodGroup", ""),
        }
    }))
    return _set_cookies(resp, access_token, refresh_token)


@app.route("/api/auth/refresh", methods=["POST"])
def refresh_tokens():
    token = request.cookies.get("refresh_token")
    if not token:
        return jsonify({"error": "No refresh token"}), 401
    try:
        payload = decode_token(token)
        if payload.get("type") != "refresh":
            raise ValueError()
    except Exception:
        return jsonify({"error": "Invalid refresh token"}), 401

    user_id = payload["sub"]
    db      = get_db()
    doc     = db.collection("users").document(user_id).get()
    if not doc.exists:
        return jsonify({"error": "User not found"}), 401

    user = doc.to_dict()
    if user.get("refreshToken") != token:
        return jsonify({"error": "Refresh token reuse detected"}), 401

    role          = user.get("role", "DONOR")
    new_access    = make_access_token(user_id, role)
    new_refresh   = make_refresh_token(user_id)

    db.collection("users").document(user_id).update({"refreshToken": new_refresh})

    resp = make_response(jsonify({"message": "Tokens refreshed"}))
    return _set_cookies(resp, new_access, new_refresh)


@app.route("/api/auth/logout", methods=["POST"])
def logout():
    token = request.cookies.get("access_token")
    if token:
        try:
            payload = decode_token(token)
            user_id = payload.get("sub")
            if user_id:
                get_db().collection("users").document(user_id).update({"refreshToken": None})
        except Exception:
            pass

    resp = make_response(jsonify({"message": "Logged out"}))
    resp.delete_cookie("access_token")
    resp.delete_cookie("refresh_token")
    return resp


@app.route("/api/auth/verify-email", methods=["GET"])
def verify_email():
    token = request.args.get("token", "")
    if not token:
        return jsonify({"error": "Token required"}), 400
    try:
        payload = decode_token(token)
        if payload.get("type") != "email_verify":
            raise ValueError()
        user_id = payload["sub"]
    except jwt.ExpiredSignatureError:
        return jsonify({"error": "Verification link expired"}), 400
    except Exception:
        return jsonify({"error": "Invalid token"}), 400

    db = get_db()
    db.collection("users").document(user_id).update({"isVerified": True})
    return jsonify({"message": "Email verified! You can now log in."})


@app.route("/api/auth/me", methods=["GET"])
@require_auth()
def get_me():
    db  = get_db()
    uid = request.user_id
    user_doc    = db.collection("users").document(uid).get()
    profile_doc = db.collection("profiles").document(uid).get()
    if not user_doc.exists:
        return jsonify({"error": "User not found"}), 404
    u = user_doc.to_dict()
    p = profile_doc.to_dict() if profile_doc.exists else {}
    return jsonify({
        "id": uid,
        "email": u["email"],
        "role": u["role"],
        "fullName": p.get("fullName", ""),
        "bloodGroup": p.get("bloodGroup", ""),
        "phone": p.get("phone", ""),
        "dateOfBirth": p.get("dateOfBirth", ""),
        "address": p.get("address", ""),
        "lastDonated": p.get("lastDonated"),
    })


# ═══════════════════════════════════════════════════════════════════════════════
# PROFILE ROUTES
# ═══════════════════════════════════════════════════════════════════════════════

@app.route("/api/profile", methods=["GET"])
@require_auth()
def get_profile():
    doc = get_db().collection("profiles").document(request.user_id).get()
    if not doc.exists:
        return jsonify({}), 200
    return jsonify(doc.to_dict())


@app.route("/api/profile", methods=["PUT"])
@require_auth()
def update_profile():
    data    = request.get_json(silent=True) or {}
    allowed = {"fullName", "bloodGroup", "phone", "dateOfBirth", "address"}
    update  = {k: v for k, v in data.items() if k in allowed}
    if not update:
        return jsonify({"error": "No valid fields"}), 422
    get_db().collection("profiles").document(request.user_id).update(update)
    return jsonify({"message": "Profile updated"})


# ═══════════════════════════════════════════════════════════════════════════════
# DONATIONS
# ═══════════════════════════════════════════════════════════════════════════════

BLOOD_GROUPS = ["A_POS","A_NEG","B_POS","B_NEG","AB_POS","AB_NEG","O_POS","O_NEG"]

@app.route("/api/donations", methods=["POST"])
@require_auth(roles=["DONOR"])
def create_donation():
    data       = request.get_json(silent=True) or {}
    units      = data.get("units")
    blood_group = data.get("bloodGroup", "").upper().replace("+","_POS").replace("-","_NEG")
    notes      = data.get("notes", "")
    donation_date = data.get("donationDate", datetime.date.today().isoformat())

    errors = {}
    if not units or not isinstance(units, (int, float)) or int(units) < 1:
        errors["units"] = "Units must be a positive integer"
    if blood_group not in BLOOD_GROUPS:
        errors["bloodGroup"] = "Invalid blood group"
    if errors:
        return jsonify({"errors": errors}), 422

    db = get_db()
    doc_ref = db.collection("donations").add({
        "donorId": request.user_id,
        "units": int(units),
        "donationDate": donation_date,
        "bloodGroup": blood_group,
        "notes": notes,
        "status": "PENDING",
        "createdAt": firestore.SERVER_TIMESTAMP,
    })
    return jsonify({"id": doc_ref[1].id, "message": "Donation recorded, awaiting approval"}), 201


@app.route("/api/donations", methods=["GET"])
@require_auth()
def list_donations():
    db   = get_db()
    role = request.user_role
    uid  = request.user_id

    if role == "ADMIN":
        docs = db.collection("donations").order_by("createdAt", direction=firestore.Query.DESCENDING).limit(100).get()
    else:
        docs = db.collection("donations").where("donorId", "==", uid).order_by("createdAt", direction=firestore.Query.DESCENDING).get()

    result = []
    for d in docs:
        item = d.to_dict()
        item["id"] = d.id
        # Serialize timestamps
        for k, v in item.items():
            if hasattr(v, "isoformat"):
                item[k] = v.isoformat()
        result.append(item)
    return jsonify(result)


@app.route("/api/donations/<donation_id>/status", methods=["PATCH"])
@require_auth(roles=["ADMIN"])
def update_donation_status(donation_id):
    data   = request.get_json(silent=True) or {}
    status = data.get("status", "").upper()
    if status not in ("APPROVED", "REJECTED"):
        return jsonify({"error": "Status must be APPROVED or REJECTED"}), 422

    db  = get_db()
    ref = db.collection("donations").document(donation_id)
    doc = ref.get()
    if not doc.exists:
        return jsonify({"error": "Donation not found"}), 404

    donation = doc.to_dict()
    old_status = donation.get("status")

    ref.update({"status": status})

    # Update inventory when approved
    if status == "APPROVED" and old_status != "APPROVED":
        bg_key = donation["bloodGroup"]
        inv_ref = db.collection("bloodInventory").document(bg_key)
        inv_doc = inv_ref.get()
        current = inv_doc.to_dict().get("units", 0) if inv_doc.exists else 0
        inv_ref.set({
            "units": current + donation.get("units", 0),
            "updatedAt": firestore.SERVER_TIMESTAMP,
        })
        # Update lastDonated in profile
        db.collection("profiles").document(donation["donorId"]).update({
            "lastDonated": firestore.SERVER_TIMESTAMP,
        })
    elif old_status == "APPROVED" and status == "REJECTED":
        # Undo inventory
        bg_key  = donation["bloodGroup"]
        inv_ref = db.collection("bloodInventory").document(bg_key)
        inv_doc = inv_ref.get()
        current = inv_doc.to_dict().get("units", 0) if inv_doc.exists else 0
        inv_ref.set({
            "units": max(0, current - donation.get("units", 0)),
            "updatedAt": firestore.SERVER_TIMESTAMP,
        })

    return jsonify({"message": f"Donation {status.lower()}"})


# ═══════════════════════════════════════════════════════════════════════════════
# BLOOD REQUESTS
# ═══════════════════════════════════════════════════════════════════════════════

@app.route("/api/requests", methods=["POST"])
@require_auth(roles=["RECIPIENT"])
def create_request():
    data         = request.get_json(silent=True) or {}
    blood_group  = data.get("bloodGroup", "").upper().replace("+","_POS").replace("-","_NEG")
    units        = data.get("units")
    hospital     = (data.get("hospitalName") or "").strip()

    errors = {}
    if blood_group not in BLOOD_GROUPS:
        errors["bloodGroup"] = "Invalid blood group"
    if not units or int(units) < 1:
        errors["units"] = "Units must be a positive integer"
    if not hospital:
        errors["hospitalName"] = "Hospital name required"
    if errors:
        return jsonify({"errors": errors}), 422

    db = get_db()
    doc_ref = db.collection("bloodRequests").add({
        "requesterId": request.user_id,
        "bloodGroup": blood_group,
        "units": int(units),
        "hospitalName": hospital,
        "status": "PENDING",
        "createdAt": firestore.SERVER_TIMESTAMP,
    })
    return jsonify({"id": doc_ref[1].id, "message": "Request submitted"}), 201


@app.route("/api/requests", methods=["GET"])
@require_auth()
def list_requests():
    db   = get_db()
    role = request.user_role
    uid  = request.user_id

    if role == "ADMIN":
        docs = db.collection("bloodRequests").order_by("createdAt", direction=firestore.Query.DESCENDING).limit(100).get()
    else:
        docs = db.collection("bloodRequests").where("requesterId", "==", uid).order_by("createdAt", direction=firestore.Query.DESCENDING).get()

    result = []
    for d in docs:
        item = d.to_dict()
        item["id"] = d.id
        for k, v in item.items():
            if hasattr(v, "isoformat"):
                item[k] = v.isoformat()
        result.append(item)
    return jsonify(result)


@app.route("/api/requests/<req_id>/status", methods=["PATCH"])
@require_auth(roles=["ADMIN"])
def update_request_status(req_id):
    data   = request.get_json(silent=True) or {}
    status = data.get("status", "").upper()
    if status not in ("APPROVED", "REJECTED", "FULFILLED"):
        return jsonify({"error": "Invalid status"}), 422

    db  = get_db()
    ref = db.collection("bloodRequests").document(req_id)
    doc = ref.get()
    if not doc.exists:
        return jsonify({"error": "Request not found"}), 404

    req_data   = doc.to_dict()
    old_status = req_data.get("status")
    ref.update({"status": status})

    # Deduct from inventory when fulfilled
    if status == "FULFILLED" and old_status != "FULFILLED":
        bg_key  = req_data["bloodGroup"]
        inv_ref = db.collection("bloodInventory").document(bg_key)
        inv_doc = inv_ref.get()
        current = inv_doc.to_dict().get("units", 0) if inv_doc.exists else 0
        inv_ref.set({
            "units": max(0, current - req_data.get("units", 0)),
            "updatedAt": firestore.SERVER_TIMESTAMP,
        })

    return jsonify({"message": f"Request {status.lower()}"})


# ═══════════════════════════════════════════════════════════════════════════════
# INVENTORY
# ═══════════════════════════════════════════════════════════════════════════════

@app.route("/api/inventory", methods=["GET"])
def get_inventory():
    db   = get_db()
    docs = db.collection("bloodInventory").get()
    inv  = {}
    for d in docs:
        item = d.to_dict()
        if "updatedAt" in item and hasattr(item["updatedAt"], "isoformat"):
            item["updatedAt"] = item["updatedAt"].isoformat()
        inv[d.id] = item
    # Ensure all blood groups present
    for bg in BLOOD_GROUPS:
        if bg not in inv:
            inv[bg] = {"units": 0}
    return jsonify(inv)


@app.route("/api/inventory/<blood_group>", methods=["PUT"])
@require_auth(roles=["ADMIN"])
def set_inventory(blood_group):
    blood_group = blood_group.upper()
    if blood_group not in BLOOD_GROUPS:
        return jsonify({"error": "Invalid blood group"}), 422
    data  = request.get_json(silent=True) or {}
    units = data.get("units")
    if units is None or int(units) < 0:
        return jsonify({"error": "Valid units required"}), 422
    get_db().collection("bloodInventory").document(blood_group).set({
        "units": int(units),
        "updatedAt": firestore.SERVER_TIMESTAMP,
    })
    return jsonify({"message": "Inventory updated"})


# ═══════════════════════════════════════════════════════════════════════════════
# ADMIN STATS
# ═══════════════════════════════════════════════════════════════════════════════

@app.route("/api/admin/stats", methods=["GET"])
@require_auth(roles=["ADMIN"])
def admin_stats():
    db = get_db()

    users_count     = len(db.collection("users").get())
    donations_docs  = db.collection("donations").get()
    requests_docs   = db.collection("bloodRequests").get()
    inventory_docs  = db.collection("bloodInventory").get()

    total_donations = len(donations_docs)
    pending_donations = sum(1 for d in donations_docs if d.to_dict().get("status") == "PENDING")
    total_requests  = len(requests_docs)
    pending_requests = sum(1 for d in requests_docs if d.to_dict().get("status") == "PENDING")

    total_units = sum(d.to_dict().get("units", 0) for d in inventory_docs)

    return jsonify({
        "usersCount": users_count,
        "totalDonations": total_donations,
        "pendingDonations": pending_donations,
        "totalRequests": total_requests,
        "pendingRequests": pending_requests,
        "totalUnitsInStock": total_units,
    })


@app.route("/api/admin/users", methods=["GET"])
@require_auth(roles=["ADMIN"])
def list_users():
    db   = get_db()
    docs = db.collection("users").limit(200).get()
    result = []
    for d in docs:
        u = d.to_dict()
        profile_doc = db.collection("profiles").document(d.id).get()
        p = profile_doc.to_dict() if profile_doc.exists else {}
        result.append({
            "id": d.id,
            "email": u.get("email"),
            "role": u.get("role"),
            "isVerified": u.get("isVerified"),
            "fullName": p.get("fullName", ""),
            "bloodGroup": p.get("bloodGroup", ""),
            "createdAt": u.get("createdAt").isoformat() if hasattr(u.get("createdAt"), "isoformat") else None,
        })
    return jsonify(result)


# ═══════════════════════════════════════════════════════════════════════════════
# SEARCH
# ═══════════════════════════════════════════════════════════════════════════════

@app.route("/api/search/donors", methods=["GET"])
def search_donors():
    blood_group = request.args.get("bloodGroup", "").upper().replace("+","_POS").replace("-","_NEG")
    if blood_group not in BLOOD_GROUPS:
        return jsonify({"error": "Invalid blood group"}), 422

    db = get_db()
    profiles = db.collection("profiles").where("bloodGroup", "==", blood_group).limit(50).get()
    result = []
    for p in profiles:
        data = p.to_dict()
        # Only return non-sensitive info
        result.append({
            "fullName": data.get("fullName"),
            "bloodGroup": data.get("bloodGroup"),
            "address": data.get("address"),
            "phone": data.get("phone"),
        })
    return jsonify(result)


# ═══════════════════════════════════════════════════════════════════════════════
# Health check
# ═══════════════════════════════════════════════════════════════════════════════

@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "service": "blood-bank-api"})


# ── Entry point (local dev) ────────────────────────────────────────────────────
if __name__ == "__main__":
    app.run(debug=True, port=5000)
