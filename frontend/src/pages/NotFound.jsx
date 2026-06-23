import { Link } from 'react-router-dom';

const NotFound = () => (
  <div className="mx-auto flex min-h-screen flex-col items-center justify-center gap-6 bg-slate-950 px-4 text-slate-100">
    <h1 className="text-5xl font-bold">404</h1>
    <p className="max-w-xl text-center text-slate-300">Page not found. Return to the dashboard or homepage.</p>
    <div className="flex gap-4">
      <Link to="/" className="rounded-full bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950">Home</Link>
      <Link to="/dashboard" className="rounded-full border border-slate-700 px-5 py-3 text-sm text-slate-100">Dashboard</Link>
    </div>
  </div>
);

export default NotFound;
