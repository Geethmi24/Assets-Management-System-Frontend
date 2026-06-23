import { Link } from 'react-router-dom';

const Home = () => (
  <div className="mx-auto flex min-h-screen max-w-5xl flex-col items-center justify-center gap-6 bg-slate-950 px-4 text-slate-100">
    <div className="rounded-3xl border border-slate-700 bg-slate-900/80 p-10 text-center shadow-xl shadow-slate-950/20">
      <h1 className="text-4xl font-semibold">Mega Pharma Smart Asset Management</h1>
      <p className="mt-4 max-w-2xl text-slate-300">Manage assets, assignments, maintenance, and reporting with a secure enterprise dashboard.</p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Link to="/login" className="rounded-full bg-emerald-500 px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-emerald-400">Login</Link>
        <Link to="/register" className="rounded-full border border-slate-700 px-6 py-3 text-sm text-slate-100 hover:bg-slate-800">Register</Link>
      </div>
    </div>
  </div>
);

export default Home;
