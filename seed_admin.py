#!/usr/bin/env python3
"""
seed_admin.py — Create or promote a user to ADMIN role.

Usage:
    python seed_admin.py --email admin@example.com --password Admin1234! --name "Admin User"

Run from the project root after setting up your .env.local and serviceAccount.json.
"""

import argparse
import json
import os
import sys
import uuid
import datetime

# Load .env.local if present
try:
    from dotenv import load_dotenv
    load_dotenv(".env.local")
    load_dotenv(".env")
except ImportError:
    pass

import bcrypt
import firebase_admin
from firebase_admin import credentials, firestore


def init_firebase():
    sa_json = os.environ.get("FIREBASE_SERVICE_ACCOUNT_JSON")
    if sa_json:
        cred = credentials.Certificate(json.loads(sa_json))
    else:
        sa_path = os.environ.get("FIREBASE_SERVICE_ACCOUNT_PATH", "api/serviceAccount.json")
        if not os.path.exists(sa_path):
            print(f"❌  Service account not found at: {sa_path}")
            print("   Set FIREBASE_SERVICE_ACCOUNT_PATH or place the file at api/serviceAccount.json")
            sys.exit(1)
        cred = credentials.Certificate(sa_path)

    if not firebase_admin._apps:
        firebase_admin.initialize_app(cred)
    return firestore.client()


def main():
    parser = argparse.ArgumentParser(description="Seed an ADMIN user into Firestore")
    parser.add_argument("--email",    required=True, help="Admin email address")
    parser.add_argument("--password", required=True, help="Admin password (min 8 chars)")
    parser.add_argument("--name",     default="Admin",  help="Admin full name")
    args = parser.parse_args()

    if len(args.password) < 8:
        print("❌  Password must be at least 8 characters")
        sys.exit(1)

    db = init_firebase()

    # Check if email already exists
    existing = db.collection("users").where("email", "==", args.email.lower()).limit(1).get()
    if existing:
        # Promote existing user
        doc = existing[0]
        db.collection("users").document(doc.id).update({
            "role": "ADMIN",
            "isVerified": True,
        })
        print(f"✅  Promoted existing user '{args.email}' to ADMIN")
        return

    # Create new admin user
    user_id  = str(uuid.uuid4())
    pw_hash  = bcrypt.hashpw(args.password.encode(), bcrypt.gensalt(rounds=12)).decode()

    db.collection("users").document(user_id).set({
        "email": args.email.lower(),
        "passwordHash": pw_hash,
        "role": "ADMIN",
        "isVerified": True,
        "refreshToken": None,
        "failedLoginAttempts": 0,
        "lockedUntil": None,
        "createdAt": firestore.SERVER_TIMESTAMP,
    })

    db.collection("profiles").document(user_id).set({
        "fullName": args.name,
        "bloodGroup": "",
        "phone": "",
        "dateOfBirth": "",
        "address": "",
        "lastDonated": None,
        "userId": user_id,
    })

    print(f"✅  Admin user created!")
    print(f"   Email    : {args.email}")
    print(f"   Password : {args.password}")
    print(f"   Role     : ADMIN")
    print(f"   User ID  : {user_id}")
    print()
    print("   You can now log in at /login with these credentials.")


if __name__ == "__main__":
    main()
