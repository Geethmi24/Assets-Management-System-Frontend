import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      await login(form);
      toast.success('Login successful');
      navigate('/dashboard');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-screen items-center justify-center bg-bg-main px-4 text-text-main">
      <div className="w-full max-w-md rounded-3xl border border-cards-gray bg-sidebar-dark/95 p-8 shadow-lg shadow-bg-main/25">
        <h2 className="text-3xl font-semibold">Login</h2>
        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <label className="block">
            <span className="text-sm text-text-secondary">Email</span>
            <input
              className="mt-1 w-full rounded-xl border border-cards-gray bg-bg-main px-3 py-2 text-text-main outline-none focus:border-primary-accent"
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              required
            />
          </label>
          <label className="block">
            <span className="text-sm text-text-secondary">Password</span>
            <input
              className="mt-1 w-full rounded-xl border border-cards-gray bg-bg-main px-3 py-2 text-text-main outline-none focus:border-primary-accent"
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              required
            />
          </label>
          <button
            type="submit"
            className="w-full rounded-full bg-primary-accent px-5 py-3 text-sm font-semibold text-text-main hover:bg-hover-orange disabled:opacity-60"
            disabled={loading}
          >
            {loading ? 'Signing in...' : 'Login'}
          </button>
        </form>
        <p className="mt-5 text-sm text-text-secondary">
          New here? <Link to="/register" className="text-primary-accent hover:text-hover-orange">Create an account</Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
