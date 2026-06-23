import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useTheme } from '../context/ThemeContext';
import { ArrowRight, Sun, Moon } from 'lucide-react';

const Landing = () => {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-bg-main text-text-main">
      {/* Navigation Bar */}
      <nav className="flex items-center justify-between px-8 py-6 bg-sidebar-dark">
        <div className="text-2xl font-bold text-primary-accent">Mega Pharma Group Of CompanyAsset Management System</div>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className={`inline-flex h-10 items-center justify-center rounded-xl border px-3 text-sm transition ${theme === 'dark' ? 'border-slate-700 bg-slate-900 text-slate-100 hover:bg-slate-800' : 'border-slate-300 bg-slate-900 text-white hover:bg-slate-800'}`}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <Link to="/dashboard" className="px-4 py-2 bg-primary-accent text-text-main rounded hover:bg-hover-orange transition">
            Dashboard
          </Link>
        </div>
      </nav>

      {/* Section 1: Hero with Video and Animated Text */}
      <section className="relative h-screen flex items-center justify-center bg-bg-main">
        <video
          className="absolute inset-0 w-full h-full object-cover opacity-50"
          autoPlay
          loop
          muted
          src="https://v.ftcdn.net/16/31/62/52/700_F_1631625256_mBoA83lXiBDz7voV91GfyVndUQp66g46_ST.mp4"
        >
          Your browser does not support the video tag.
        </video>
        <div className="relative z-10 text-center">
          <motion.h1
            className="text-6xl font-bold mb-4 text-white"
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1 }}
          >
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5, duration: 1 }}
            >
              Asset
            </motion.span>{' '}
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1, duration: 1 }}
            >
              Management
            </motion.span>{' '}
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.5, duration: 1 }}
            >
              System
            </motion.span>
          </motion.h1>
          <motion.p
            className="text-xl text-white mb-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 2, duration: 1 }}
          >
            Efficiently manage your IT assets with our comprehensive system.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 2.5, duration: 0.5 }}
          >
            <Link to="/dashboard" className="inline-flex items-center gap-2 px-6 py-3 bg-primary-accent text-text-main rounded hover:bg-hover-orange transition">
              Get Started <ArrowRight size={20} />
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Section 2: Features */}
      <section className="py-20 bg-sidebar-dark">
        <div className="max-w-6xl mx-auto px-8">
          <h2 className="text-4xl font-bold text-center mb-12">Features</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-cards-gray p-6 rounded-lg">
              <h3 className="text-xl font-semibold mb-4 text-primary-accent">Asset Tracking</h3>
              <p className="text-text-secondary">Track all your IT assets in real-time with detailed information.</p>
            </div>
            <div className="bg-cards-gray p-6 rounded-lg">
              <h3 className="text-xl font-semibold mb-4 text-primary-accent">Ticket Management</h3>
              <p className="text-text-secondary">Manage help desk tickets efficiently with our system.</p>
            </div>
            <div className="bg-cards-gray p-6 rounded-lg">
              <h3 className="text-xl font-semibold mb-4 text-primary-accent">Reporting</h3>
              <p className="text-text-secondary">Generate comprehensive reports for better insights.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Call to Action */}
      <section className="py-20 bg-bg-main">
        <div className="max-w-4xl mx-auto px-8 text-center">
          <h2 className="text-4xl font-bold mb-8">Ready to Manage Your Assets?</h2>
          <p className="text-xl text-text-secondary mb-8">Join thousands of organizations using our system.</p>
          <Link to="/dashboard" className="inline-flex items-center gap-2 px-8 py-4 bg-primary-accent text-text-main rounded hover:bg-hover-orange transition text-lg">
            Start Now <ArrowRight size={24} />
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Landing;