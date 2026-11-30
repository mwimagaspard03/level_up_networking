import { Mail, MessageCircle, Globe, ShieldCheck, Network, Code2 } from 'lucide-react';
import CreatorPhoto from '@/src/components/layout/CreatorPhoto';

const skills = [
  { icon: Network, label: 'Cisco Networking Technician Support' },
  { icon: ShieldCheck, label: 'Cisco Junior Analyst CyberSecurity' },
  { icon: Code2, label: 'Développeur web & mobile' },
];

export default function CreatorAbout() {
  return (
    <div className="nl-creator">
      <CreatorPhoto className="nl-creator__photo" variant="profile" />
      <div className="nl-creator__body">
        <span className="nl-eyebrow">Le créateur</span>
        <h3 className="nl-creator__name">Mwima Mupila Gaspard</h3>
        <p className="nl-creator__bio">
          Passionné par l’architecture des réseaux et la cybersécurité, je mets
          mon expérience de terrain au service de ceux qui veulent apprendre
          vraiment. Certifié Cisco en support réseau et en analyse
          cybersécurité, je développe aussi des applications web et mobiles :
          cette plateforme est née de cette double culture, technique et
          pédagogique. Mon objectif est simple — rendre les réseaux clairs,
          concrets et accessibles, une leçon à la fois.
        </p>
        <ul className="nl-creator__skills">
          {skills.map(({ icon: Icon, label }) => (
            <li key={label}>
              <Icon size={15} aria-hidden="true" />
              {label}
            </li>
          ))}
        </ul>
        <div className="nl-creator__links">
          <a href="mailto:mupilagaspard1@gmail.com">
            <Mail size={15} aria-hidden="true" /> mupilagaspard1@gmail.com
          </a>
          <a href="https://wa.me/243831857841" target="_blank" rel="noreferrer noopener">
            <MessageCircle size={15} aria-hidden="true" /> WhatsApp
          </a>
          <a
            href="https://web.facebook.com/GaspardMwimaMupilaSn"
            target="_blank"
            rel="noreferrer noopener"
          >
            <Globe size={15} aria-hidden="true" /> Facebook
          </a>
        </div>
      </div>
    </div>
  );
}
