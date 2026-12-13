
import React from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from '../../components/Navbar.jsx';
import Footer from '../../components/Footer.jsx';

const AchievementsLayout = () => {
  return (
    <>
      <header><Navbar /></header>
      <main className="flex w-full justify-center px-4 py-8 text-(--secondary-color) sm:px-7 lg:px-8">
        <div className="w-full max-w-[1500px]">
          <Outlet />
        </div>
      </main>
      <Footer />
    </>
  );
};

export default AchievementsLayout;