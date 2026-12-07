'use client';

import { Check, X } from 'lucide-react';
import {
  passwordChecks,
  passwordScore,
  passwordStrengthLabel,
  passwordStrengthTone,
} from '@/src/lib/auth/password-policy';

type PasswordStrengthProps = {
  password: string;
  minLength?: number;
  id?: string;
};

export default function PasswordStrength({
  password,
  minLength = 8,
  id = 'password-strength',
}: PasswordStrengthProps) {
  const checks = passwordChecks(password, minLength);
  const score = passwordScore(checks);
  const label = passwordStrengthLabel(checks);
  const tone = passwordStrengthTone(checks);

  return (
    <div className="nl-password-strength" id={id}>
      <div className="nl-password-strength__head">
        <span>Force du mot de passe</span>
        <b data-tone={tone}>{label}</b>
      </div>
      <div
        className="nl-password-strength__bar"
        role="progressbar"
        aria-label="Force du mot de passe"
        aria-valuemin={0}
        aria-valuemax={checks.length}
        aria-valuenow={score}
        aria-valuetext={`${label} : ${score} critères sur ${checks.length}`}
      >
        <span style={{ width: `${(score / checks.length) * 100}%` }} data-tone={tone} />
      </div>
      <ul>
        {checks.map((check) => (
          <li key={check.id} data-met={check.met}>
            {check.met ? (
              <Check size={13} aria-hidden="true" />
            ) : (
              <X size={13} aria-hidden="true" />
            )}
            {check.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
