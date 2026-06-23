import Sidebar from '../components/Sidebar';

const MainLayout = ({ children }) => {
  return <Sidebar>{children}</Sidebar>;
};

export default MainLayout;
