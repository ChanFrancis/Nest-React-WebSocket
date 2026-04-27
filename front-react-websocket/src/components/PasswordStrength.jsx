const rules = [
    { label: 'Au moins 8 caractères', test: (p) => p.length >= 8 },
    { label: 'Une lettre majuscule', test: (p) => /[A-Z]/.test(p) },
    { label: 'Une lettre minuscule', test: (p) => /[a-z]/.test(p) },
    { label: 'Un chiffre', test: (p) => /\d/.test(p) },
    { label: 'Un caractère spécial', test: (p) => /[!@#$%^&*()_+\-={};':"\\|,.<>/?`.~]/.test(p) },
  ];
  
  export default function PasswordStrength({ password }) {
    if (!password) return null;
  
    return (
      <ul className="mt-2 space-y-1">
        {rules.map((rule) => (
          <li key={rule.label} className="flex items-center gap-2 text-sm">
            <span className={rule.test(password) ? 'text-green-500' : 'text-red-400'}>
              {rule.test(password) ? 'ok ' : 'Nope '}
            </span>
            <span className={rule.test(password) ? 'text-green-600' : 'text-gray-400'}>
              {rule.label}
            </span>
          </li>
        ))}
      </ul>
    );
  }