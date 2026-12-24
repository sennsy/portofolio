import React from 'react';
import { ArrowUpRight, Check, Copy, Mail } from 'lucide-react';
import {
  V2_ASSETS,
  V2_BRAND,
  V2_CONTACT,
  V2_SECTION_LABELS,
  V2_SKILLS,
} from './v2-data';

interface V2AboutContactProps {
  copied: boolean;
  onCopyEmail: () => void;
}

function InstagramIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  );
}

export function V2AboutContact({ copied, onCopyEmail }: V2AboutContactProps) {
  return (
    <>
      {/* // 03 · TENTANG */}
      <section id="tentang" className="v2-section v2-reveal" aria-labelledby="v2-about-heading">
        <div className="v2-shell">
          <div className="v2-section-head">
            <span className="v2-section-label">{V2_SECTION_LABELS.about}</span>
            <h2 id="v2-about-heading" className="v2-section-title">
              Tentang
            </h2>
          </div>

          <div className="v2-about-grid">
            <div className="v2-about-left">
              <p className="v2-about-statement">{V2_BRAND.aboutText}</p>

              <figure className="v2-skill-frame">
                <div
                  className="v2-skill-grid v2-skill-img"
                  role="list"
                  aria-label={V2_ASSETS.skill.alt}
                >
                  {V2_SKILLS.map((skill) => (
                    <div key={skill.id} className="v2-skill-badge" role="listitem" title={skill.name}>
                      <span className={`v2-skill-icon v2-skill-icon--${skill.id}`} aria-hidden="true">
                        <img
                          src={skill.iconSrc}
                          alt=""
                          className={`v2-skill-badge-photo ${skill.cover ? 'v2-skill-badge-photo--cover' : ''}`}
                          loading="lazy"
                          decoding="async"
                        />
                      </span>
                      <span className="v2-skill-badge-label">{skill.shortLabel}</span>
                    </div>
                  ))}
                </div>
                <figcaption className="v2-skill-caption">
                  <span>{V2_BRAND.name}</span>
                  <span>{V2_SKILLS.length} KEAHLIAN</span>
                </figcaption>
              </figure>
            </div>

            <div className="v2-about-right">
              <ul className="v2-skill-list" aria-label="Daftar keahlian">
                {V2_SKILLS.map((skill) => (
                  <li key={skill.index} className="v2-skill-row">
                    <span className="v2-skill-index">{skill.index}</span>
                    <span className="v2-skill-name">{skill.name}</span>
                    <span className="v2-skill-level">{skill.level}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* // 04 · KONTAK */}
      <section id="kontak" className="v2-section v2-reveal" aria-labelledby="v2-contact-heading">
        <div className="v2-shell">
          <div className="v2-section-head">
            <span className="v2-section-label">{V2_SECTION_LABELS.contact}</span>
            <h2 id="v2-contact-heading" className="v2-section-title">
              Kontak
            </h2>
          </div>

          <div className="v2-contact-grid">
            <div className="v2-contact-left">
              <p className="v2-contact-lead">{V2_BRAND.contactLead}</p>

              <div className="v2-email-box">
                <span className="v2-email-value">{V2_CONTACT.email}</span>
                <button
                  type="button"
                  className={`v2-btn ${copied ? 'v2-btn-primary' : 'v2-btn-outline'} v2-copy-btn`}
                  onClick={onCopyEmail}
                >
                  {copied ? (
                    <Check size={14} strokeWidth={2.2} aria-hidden="true" />
                  ) : (
                    <Copy size={14} strokeWidth={2} aria-hidden="true" />
                  )}
                  <span>{copied ? 'Disalin' : 'Salin Email'}</span>
                </button>
              </div>
            </div>

            <div className="v2-contact-links">
              <a
                href={V2_CONTACT.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="v2-contact-row"
              >
                <div className="v2-contact-row-main">
                  <span className="v2-contact-row-index">01</span>
                  <span className="v2-contact-row-label">WhatsApp</span>
                </div>
                <span className="v2-contact-row-meta">
                  <span>Order Desain</span>
                  <ArrowUpRight size={15} strokeWidth={2} aria-hidden="true" />
                </span>
              </a>

              <a href={`mailto:${V2_CONTACT.email}`} className="v2-contact-row">
                <div className="v2-contact-row-main">
                  <span className="v2-contact-row-index">02</span>
                  <span className="v2-contact-row-label">Email</span>
                </div>
                <span className="v2-contact-row-meta">
                  <Mail size={15} strokeWidth={1.9} aria-hidden="true" />
                  <span>{V2_CONTACT.email}</span>
                  <ArrowUpRight size={15} strokeWidth={2} aria-hidden="true" />
                </span>
              </a>

              <a
                href={V2_CONTACT.instagramHref}
                target="_blank"
                rel="noopener noreferrer"
                className="v2-contact-row"
              >
                <div className="v2-contact-row-main">
                  <span className="v2-contact-row-index">03</span>
                  <span className="v2-contact-row-label">Instagram</span>
                </div>
                <span className="v2-contact-row-meta">
                  <InstagramIcon />
                  <span>{V2_CONTACT.instagramHandle}</span>
                  <ArrowUpRight size={15} strokeWidth={2} aria-hidden="true" />
                </span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
