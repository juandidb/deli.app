import { useState } from 'react';
import { sbSignUp } from '../services/supabaseApi';
import { useNavigate } from 'react-router-dom';

export default function RegisterPage() {
  const [email, setEmail] = useState('');


// Eliminado: ahora todo el flujo de ingreso y registro está en AuthPage.tsx
}
