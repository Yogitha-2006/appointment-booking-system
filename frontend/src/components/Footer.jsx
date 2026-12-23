import { Link } from 'react-router-dom';
import { CalendarCheck, Mail, MapPin, Phone } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Link to="/" className="brand" style={{ color: '#fff', marginBottom: 12 }}>
              <span className="brand-icon">
                <CalendarCheck size={20} />
              </span>
              <div>
                Book<span style={{ color: '#60a5fa' }}>Ease</span>
              </div>
            </Link>
            <p style={{ color: '#94a3b8', fontSize: '0.9rem', maxWidth: 320, marginTop: 10 }}>
              A modern, secure Appointment Booking Management System built with React, Spring Boot,
              JWT Security, and MySQL for seamless real-time scheduling.
            </p>
          </div>

          <div>
            <h4>Platform</h4>
            <ul>
              <li><Link to="/services">Browse Services</Link></li>
              <li><Link to="/providers">Find Providers</Link></li>
              <li><Link to="/book">Book Appointment</Link></li>
              <li><Link to="/about">About Us</Link></li>
            </ul>
          </div>

          <div>
            <h4>Account</h4>
            <ul>
              <li><Link to="/login">Login</Link></li>
              <li><Link to="/register">Customer Sign Up</Link></li>
              <li><Link to="/register-provider">Become a Provider</Link></li>
              <li><Link to="/contact">Contact Support</Link></li>
            </ul>
          </div>

          <div>
            <h4>Contact</h4>
            <ul style={{ color: '#94a3b8' }}>
              <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <MapPin size={15} /> Madhapur, Hyderabad, India
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Phone size={15} /> +91 98765 43210
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Mail size={15} /> support@bookease.com
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} BookEase Appointment Booking System. All rights reserved.</span>
          <span>Built with Java Spring Boot, React.js & MySQL</span>
        </div>
      </div>
    </footer>
  );
}
