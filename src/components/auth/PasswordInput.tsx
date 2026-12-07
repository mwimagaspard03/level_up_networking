'use client';

import { useState, type ReactNode } from 'react';
import { Eye, EyeOff } from 'lucide-react';

type PasswordInputProps = {
  id: string;
  name: string;
  label: string;
  autoComplete: string;
  value: string;
  onChange: (value: string) => void;
  minLength?: number;
  maxLength?: number;
  disabled?: boolean;
  required?: boolean;
  hint?: ReactNode;
  hintId?: string;
  error?: string;
  errorId?: string;
  invalid?: boolean;
  describedBy?: string;
  toggleLabel?: string;
};

export default function PasswordInput({
  id,
  name,
  label,
  autoComplete,
  value,
  onChange,
  minLength,
  maxLength = 128,
  disabled = false,
  required = true,
  hint,
  hintId,
  error,
  errorId = `${id}-error`,
  invalid = false,
  describedBy,
  toggleLabel = 'Afficher le mot de passe',
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const capsId = `${id}-caps`;
  const describedByIds =
    [hintId, error ? errorId : '', capsLock ? capsId : '', describedBy]
      .filter(Boolean)
      .join(' ') || undefined;

  return (
    <div className="nl-field">
      <label className="nl-label" htmlFor={id}>
        {label}
      </label>
      <div className="nl-password">
        <input
          className="nl-input"
          id={id}
          name={name}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          minLength={minLength}
          maxLength={maxLength}
          required={required}
          disabled={disabled}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => setCapsLock(event.getModifierState('CapsLock'))}
          onKeyUp={(event) => setCapsLock(event.getModifierState('CapsLock'))}
          onBlur={() => setCapsLock(false)}
          aria-invalid={invalid || error ? true : undefined}
          aria-describedby={describedByIds}
        />
        <button
          className="nl-password__toggle"
          type="button"
          aria-label={
            visible
              ? toggleLabel.replace(/^Afficher/, 'Masquer')
              : toggleLabel
          }
          aria-pressed={visible}
          title={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
          disabled={disabled}
          onClick={() => setVisible((current) => !current)}
        >
          {visible ? (
            <EyeOff size={16} aria-hidden="true" />
          ) : (
            <Eye size={16} aria-hidden="true" />
          )}
        </button>
      </div>
      {hint ? (
        <span className="nl-hint" id={hintId}>
          {hint}
        </span>
      ) : null}
      {error ? (
        <span className="nl-field__error" id={errorId}>
          {error}
        </span>
      ) : null}
      {capsLock ? (
        <span className="nl-hint nl-hint--caps" id={capsId} role="status">
          Verrouillage majuscules activé.
        </span>
      ) : null}
    </div>
  );
}
