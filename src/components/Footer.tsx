import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Footer() {
  const { user, adminSetupRequired } = useAuth();

  return (
    <footer className="border-t border-white/10 bg-[#050505] pt-16 pb-10">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-6">
          {/* Brand Column */}
          <div className="lg:col-span-2">
            <Link
              to="/"
              className="font-cinema text-3xl font-bold tracking-[0.12em] text-[#D8B447] uppercase"
            >
              MOVIE LOVE
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#AFAFAF]">
              Curated cinema, original prestige series, theatrical previews, and personal
              watchlists crafted for audiences who love film.
            </p>
            <p className="mt-4 text-xs text-[#AFAFAF]/75">
              Demo catalog titles and sample platform ratings are provided for showcase purposes and
              can be replaced via the Admin Panel.
            </p>
          </div>

          {/* MOVIES */}
          <div>
            <h3 className="font-cinema text-sm font-semibold tracking-[0.14em] text-white uppercase">
              Movies
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#AFAFAF]">
              <li>
                <Link to="/movies?genre=Action" className="transition-colors hover:text-[#D8B447]">
                  Action
                </Link>
              </li>
              <li>
                <Link to="/movies?genre=Comedy" className="transition-colors hover:text-[#D8B447]">
                  Comedy
                </Link>
              </li>
              <li>
                <Link to="/movies?genre=Horror" className="transition-colors hover:text-[#D8B447]">
                  Horror
                </Link>
              </li>
              <li>
                <Link to="/movies?genre=Animation" className="transition-colors hover:text-[#D8B447]">
                  Animation
                </Link>
              </li>
              <li>
                <Link to="/movies?genre=Fantasy" className="transition-colors hover:text-[#D8B447]">
                  Fantasy
                </Link>
              </li>
            </ul>
          </div>

          {/* SERIES */}
          <div>
            <h3 className="font-cinema text-sm font-semibold tracking-[0.14em] text-white uppercase">
              Series
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#AFAFAF]">
              <li>
                <Link to="/tv-shows" className="transition-colors hover:text-[#D8B447]">
                  Reality Shows
                </Link>
              </li>
              <li>
                <Link to="/tv-shows" className="transition-colors hover:text-[#D8B447]">
                  Classic Shows
                </Link>
              </li>
              <li>
                <Link to="/tv-shows?genre=Comedy" className="transition-colors hover:text-[#D8B447]">
                  Comedy
                </Link>
              </li>
              <li>
                <Link to="/tv-shows?genre=Drama" className="transition-colors hover:text-[#D8B447]">
                  Drama
                </Link>
              </li>
              <li>
                <Link to="/tv-shows?genre=Fantasy" className="transition-colors hover:text-[#D8B447]">
                  Fantasy
                </Link>
              </li>
            </ul>
          </div>

          {/* SUPPORT */}
          <div>
            <h3 className="font-cinema text-sm font-semibold tracking-[0.14em] text-white uppercase">
              Support
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#AFAFAF]">
              <li>
                <Link to="/about" className="transition-colors hover:text-[#D8B447]">
                  General Information
                </Link>
              </li>
              <li>
                <Link to="/privacy-policy" className="transition-colors hover:text-[#D8B447]">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="transition-colors hover:text-[#D8B447]">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link to="/contact" className="transition-colors hover:text-[#D8B447]">
                  Help Center
                </Link>
              </li>
              <li>
                <Link to="/contact" className="transition-colors hover:text-[#D8B447]">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* SOCIAL */}
          <div>
            <h3 className="font-cinema text-sm font-semibold tracking-[0.14em] text-white uppercase">
              Social
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#AFAFAF]">
              <li>
                <a
                  href="https://facebook.com"
                  target="_blank"
                  rel="noreferrer"
                  className="transition-colors hover:text-[#D8B447]"
                >
                  Facebook
                </a>
              </li>
              <li>
                <a
                  href="https://instagram.com"
                  target="_blank"
                  rel="noreferrer"
                  className="transition-colors hover:text-[#D8B447]"
                >
                  Instagram
                </a>
              </li>
              <li>
                <a
                  href="https://x.com"
                  target="_blank"
                  rel="noreferrer"
                  className="transition-colors hover:text-[#D8B447]"
                >
                  X
                </a>
              </li>
              <li>
                <a
                  href="https://youtube.com"
                  target="_blank"
                  rel="noreferrer"
                  className="transition-colors hover:text-[#D8B447]"
                >
                  YouTube
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-6 text-xs text-[#AFAFAF] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} Movie Love Streaming Platform. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link to="/about" className="hover:text-white">
              About
            </Link>
            <Link to="/privacy-policy" className="hover:text-white">
              Privacy
            </Link>
            <Link to="/terms" className="hover:text-white">
              Terms
            </Link>
            {(user?.role === 'admin' || adminSetupRequired) && (
              <Link to="/admin" className="text-[#D8B447] hover:underline">
                Admin Portal
              </Link>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
