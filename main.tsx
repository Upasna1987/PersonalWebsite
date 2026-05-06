import React from 'react';
import ReactDOM from 'react-dom/client';
import './tailwind.css';
import App from './App';
import About from './About';
import Contact from './Contact';
import JobTracker from './JobTracker';
import { BrowserRouter as Router, Route, Routes, Link } from 'react-router-dom';

const Nav: React.FC = () => (
  <nav className="border-b p-4 flex gap-4 text-sm">
    <Link to="/" className="font-semibold">Home</Link>
    <Link to="/about">About</Link>
    <Link to="/contact">Contact</Link>
    <Link to="/jobs" className="ml-auto bg-blue-600 text-white px-3 py-1 rounded">
      Job Tracker
    </Link>
  </nav>
);

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <Router>
      <Nav />
      <Routes>
        <Route path="/" element={<App />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/jobs" element={<JobTracker />} />
      </Routes>
    </Router>
  </React.StrictMode>,
);
