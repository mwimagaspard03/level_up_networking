import React from 'react';
import { Mail, MessageCircle, Link as LinkIcon } from 'lucide-react';

export default function CreatorAbout() {
  return (
    <section className="management-card" style={{ marginTop: '2rem' }}>
      <div className="management-card__head">
        <h2>À propos du créateur</h2>
      </div>
      <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'flex-start', flexWrap: 'wrap' }}>
        {/* Placeholder pour la photo */}
        <div style={{ width: '120px', height: '120px', borderRadius: '50%', background: 'var(--nl2-border)', flexShrink: 0, overflow: 'hidden' }}>
          <img src="/gaspard.jpg" alt="Mwima Mupila Gaspard" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </div>
        <div style={{ flex: 1, minWidth: '250px' }}>
          <h3 style={{ margin: '0 0 0.5rem 0', color: 'var(--nl2-ice)' }}>Mwima Mupila Gaspard</h3>
          <p style={{ color: 'var(--nl2-steel)', fontSize: '0.9rem', marginBottom: '1rem' }}>
            Passionné par l'architecture des réseaux et la sécurité informatique, je suis expert certifié <strong>Cisco (Networking Technician Support & Junior Analyst Cybersecurity)</strong>. 
            Mon approche allie la rigueur technique du déploiement réseau à la puissance du développement web et mobile. 
            Je conçois cette plateforme pour partager mon expertise et accompagner la nouvelle génération d'ingénieurs à maîtriser les fondations du numérique avec confiance et pragmatisme.
          </p>
          <div style={{ display: 'flex', gap: '1rem' }}>
            <a href="mailto:mupilagaspard1@gmail.com" className="text-link"><Mail size={18} /></a>
            <a href="https://web.facebook.com/GaspardMwimaMupilaSn" target="_blank" rel="noreferrer" className="text-link"><LinkIcon size={18} /></a>
            <a href="https://wa.me/243831857841" target="_blank" rel="noreferrer" className="text-link"><MessageCircle size={18} /></a>
          </div>
        </div>
      </div>
    </section>
  );
}
