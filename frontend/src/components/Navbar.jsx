import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

const Navbar = () => {
  const { user, logout } = useContext(AuthContext);
  return (
    <header className="bg-white shadow">
      <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8 flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">Smart IT Asset Manager</h1>
        <div>
          <span>{user?.username}</span>
          <button onClick={logout} className="ml-4 bg-red-500 text-white px-4 py-2 rounded">Logout</button>
        </div>
      </div>
    </header>
  );
};

export default Navbar;