import { Link } from "react-router-dom";
import { APP_NAME } from "../config";
import Logo from "./Logo";

export default function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-400">
      <div className="max-w-6xl mx-auto px-4 py-12 grid gap-8 md:grid-cols-4">
        <div>
          <Logo light />
          <p className="mt-3 text-sm">Everything Zimbabwe is selling, in one place.</p>
        </div>
        <div>
          <p className="text-white font-semibold mb-3">Explore</p>
          <ul className="space-y-2 text-sm">
            <li><Link to="/browse" className="hover:text-white">Browse adverts</Link></li>
            <li><Link to="/post" className="hover:text-white">Post an advert</Link></li>
            <li><Link to="/saved" className="hover:text-white">Saved adverts</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-white font-semibold mb-3">Account</p>
          <ul className="space-y-2 text-sm">
            <li><Link to="/login" className="hover:text-white">Login</Link></li>
            <li><Link to="/register" className="hover:text-white">Register</Link></li>
            <li><Link to="/my-adverts" className="hover:text-white">My adverts</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-white font-semibold mb-3">Legal</p>
          <ul className="space-y-2 text-sm">
            <li><Link to="/terms" className="hover:text-white">Terms of Use</Link></li>
            <li><Link to="/privacy" className="hover:text-white">Privacy Policy</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-800 text-center text-xs py-5">
        © {new Date().getFullYear()} {APP_NAME}. Made in Zimbabwe 🇿🇼
      </div>
    </footer>
  );
}