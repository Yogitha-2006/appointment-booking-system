import { Database, Lock, Server, ShieldCheck, Smartphone, Zap } from 'lucide-react';
import { usePageTitle } from '../hooks/usePageHelpers';

const FEATURES = [
  {
    icon: Lock,
    title: 'JWT & Spring Security',
    desc: 'Stateless Bearer token authentication with BCrypt password hashing and role-based access control.',
  },
  {
    icon: Database,
    title: 'Normalized MySQL Schema',
    desc: 'Seven relational tables with foreign keys, unique constraints, indexes, and transactional integrity.',
  },
  {
    icon: Server,
    title: 'Layered Spring Boot API',
    desc: 'Clean separation across Controller, Service, Repository, Entity, DTO, Security, and Exception layers.',
  },
  {
    icon: ShieldCheck,
    title: 'Double-Booking Prevention',
    desc: 'Pessimistic write row locks ensure two customers can never book the same slot simultaneously.',
  },
  {
    icon: Zap,
    title: 'Real-Time Slot Release',
    desc: 'Cancelling or rejecting an eligible booking immediately frees the slot for other customers.',
  },
  {
    icon: Smartphone,
    title: 'Responsive React UI',
    desc: 'Modern white-and-blue interface designed cleanly for desktops, tablets, and mobile devices.',
  },
];

export default function AboutPage() {
  usePageTitle('About');

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <h1>About BookEase</h1>
          <p>
            A full-stack Appointment Booking Management System engineered for reliability,
            security, and effortless scheduling across customers, providers, and administrators.
          </p>
        </div>
      </section>

      <section className="page-section">
        <div className="container">
          <div className="grid-2" style={{ marginBottom: 44, alignItems: 'center' }}>
            <div>
              <span className="section-tag">Project Objective</span>
              <h2>Built for Real-World Scheduling Workflows</h2>
              <p>
                BookEase eliminates manual scheduling conflicts, missed calls, and paper registers.
                Customers can browse verified professionals, inspect live open slots on an
                interactive calendar, and confirm bookings with immediate reference IDs.
              </p>
              <p>
                Service providers manage their offered services, publish custom availability slots,
                and control appointment statuses from PENDING to CONFIRMED, COMPLETED, REJECTED,
                or CANCELLED. Administrators maintain complete oversight over users, provider
                approvals, services, and platform statistics.
              </p>
            </div>
            <div className="card" style={{ background: 'var(--primary-light)', borderColor: 'var(--primary-subtle)' }}>
              <h3 style={{ marginBottom: 14 }}>Technology Stack</h3>
              <ul style={{ margin: 0, paddingLeft: 18, color: 'var(--text-secondary)', lineHeight: 2 }}>
                <li><strong>Frontend:</strong> React.js, React Router, Axios, Lucide React, CSS3</li>
                <li><strong>Backend:</strong> Java, Spring Boot, Spring Web, Spring Data JPA, Hibernate</li>
                <li><strong>Security:</strong> Spring Security, JWT (JJWT), BCrypt Password Hashing</li>
                <li><strong>Database:</strong> MySQL 8.0 (normalized 7-table schema)</li>
                <li><strong>Build & Testing:</strong> Maven, Vite, JUnit 5, MockMvc</li>
              </ul>
            </div>
          </div>

          <div className="section-header">
            <span className="section-tag">Architecture Highlights</span>
            <h2>Why Our Design Stands Out</h2>
          </div>

          <div className="grid-3">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="card">
                <div className="card-icon"><Icon size={24} /></div>
                <h3>{title}</h3>
                <p style={{ marginBottom: 0, fontSize: '0.92rem' }}>{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
