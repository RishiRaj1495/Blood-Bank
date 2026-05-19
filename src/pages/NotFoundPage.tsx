import { Link } from "react-router-dom";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export default function NotFoundPage() {
  useDocumentTitle("Page Not Found");
  return (
    <div className="min-h-screen bg-neutral-950 flex items-center justify-center px-4 pt-20">
      <div className="text-center">
        <p className="text-[120px] font-black text-neutral-900 leading-none select-none">404</p>
        <h1 className="text-2xl font-bold text-white mt-4 mb-2">Page not found</h1>
        <p className="text-neutral-500 mb-8">The page you're looking for doesn't exist or was moved.</p>
        <Link
          to="/"
          className="bg-red-600 hover:bg-red-500 text-white px-6 py-2.5 rounded-full font-medium transition-colors"
        >
          Back to Home
        </Link>
      </div>
    </div>
  );
}
