import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import api from '../api/client';

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState('loading');
  const token = searchParams.get('token');

  useEffect(() => {
    if (!token) {
      setStatus('invalid');
      return;
    }
    api.get(`/auth/verify-email?token=${token}`)
      .then(() => setStatus('success'))
      .catch(() => setStatus('error'));
  }, [token]);

  const content = {
    loading: {
      icon: (
        <svg className="animate-spin" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
          <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
        </svg>
      ),
      title: 'Vérification en cours…',
      message: 'Patientez quelques instants.',
      color: 'bg-indigo-600',
    },
    success: {
      icon: (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
        </svg>
      ),
      title: 'Email vérifié !',
      message: 'Votre compte est activé. Vous pouvez maintenant vous connecter.',
      color: 'bg-green-500',
    },
    error: {
      icon: (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>
      ),
      title: 'Lien invalide',
      message: 'Ce lien est expiré ou déjà utilisé.',
      color: 'bg-red-500',
    },
    invalid: {
      icon: (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>
      ),
      title: 'Lien manquant',
      message: 'Aucun token de vérification trouvé dans l\'URL.',
      color: 'bg-red-500',
    },
  }[status];

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 to-purple-50">
      <div className="w-full max-w-md px-4">
        <div className="text-center mb-8">
          <div className={`inline-flex items-center justify-center w-14 h-14 rounded-2xl ${content.color} mb-4`}>
            {content.icon}
          </div>
          <h1 className="text-2xl font-bold text-gray-900">{content.title}</h1>
          <p className="text-gray-500 text-sm mt-2">{content.message}</p>
        </div>

        {status === 'success' && (
          <div className="text-center">
            <Link
              to="/login"
              className="inline-block bg-indigo-600 text-white px-6 py-2.5 rounded-xl text-sm font-medium hover:bg-indigo-700 transition"
            >
              Se connecter
            </Link>
          </div>
        )}

        {(status === 'error' || status === 'invalid') && (
          <div className="text-center">
            <Link
              to="/register"
              className="inline-block text-indigo-600 text-sm font-medium hover:underline"
            >
              Créer un nouveau compte
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
