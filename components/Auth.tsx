import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
} from 'firebase/auth';
import { auth } from '../services/firebase';

const Auth: React.FC = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    
    if (isLogin) {
      try {
        await signInWithEmailAndPassword(auth, email, password);
      } catch (err: any) {
        setError(getFriendlyErrorMessage(err.code));
      }
    } else {
      if (password.length < 6) {
        setError("A senha deve ter pelo menos 6 caracteres.");
        return;
      }
      try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(userCredential.user, { displayName: name });
      } catch (err: any) {
        setError(getFriendlyErrorMessage(err.code));
      }
    }
  };

  const handlePasswordReset = async () => {
      if(!email) {
          setError("Por favor, insira seu e-mail para redefinir a senha.");
          return;
      }
      try {
          await sendPasswordResetEmail(auth, email);
          setMessage("Link para redefinição de senha enviado para o seu e-mail.");
          setError('');
      } catch (err: any) {
          setError(getFriendlyErrorMessage(err.code));
      }
  }

  const getFriendlyErrorMessage = (code: string) => {
      switch (code) {
          case 'auth/invalid-email':
              return 'O formato do e-mail é inválido.';
          case 'auth/user-not-found':
          case 'auth/wrong-password':
                return 'E-mail ou senha incorretos.';
          case 'auth/email-already-in-use':
              return 'Este e-mail já está em uso.';
          case 'auth/weak-password':
              return 'A senha é muito fraca. Use pelo menos 6 caracteres.';
          default:
              return 'Ocorreu um erro. Tente novamente.';
      }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        {/* Área da Marca / Logo */}
        <div className="text-center mb-6">
          <div className="flex justify-center items-center gap-3 text-5xl mb-2">
             <i className="fas fa-globe-americas text-blue-600"></i>
             <i className="fas fa-leaf text-green-500 text-4xl"></i>
          </div>
          <h1 className="text-3xl font-extrabold text-gray-800 tracking-tight">
            DietWorld <span className="text-blue-600">PRO</span>
          </h1>
          <p className="mt-2 text-sm text-gray-500">Gestão nutricional avançada</p>
        </div>

        <div>
          <h2 className="mt-6 text-center text-2xl font-bold text-gray-900">
            {isLogin ? 'Acesse sua conta' : 'Crie sua conta'}
          </h2>
        </div>
        <div className="bg-white p-8 rounded-lg shadow-lg">
            <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
              <div className="rounded-md shadow-sm -space-y-px">
                {!isLogin && (
                  <div>
                    <input
                      id="name"
                      name="name"
                      type="text"
                      required
                      className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-t-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 focus:z-10 sm:text-sm"
                      placeholder="Nome Completo"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                )}
                <div>
                  <input
                    id="email-address"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    className={`appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 ${isLogin ? 'rounded-t-md' : ''} focus:outline-none focus:ring-blue-500 focus:border-blue-500 focus:z-10 sm:text-sm`}
                    placeholder="Endereço de e-mail"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-b-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 focus:z-10 sm:text-sm"
                    placeholder="Senha"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>

              {error && <p className="text-red-500 text-sm text-center">{error}</p>}
              {message && <p className="text-green-500 text-sm text-center">{message}</p>}

              <div className="flex items-center justify-between">
                <div className="text-sm">
                  <button type="button" onClick={() => setIsLogin(!isLogin)} className="font-medium text-blue-600 hover:text-blue-500">
                    {isLogin ? 'Não tem uma conta? Cadastre-se' : 'Já tem uma conta? Faça login'}
                  </button>
                </div>
                {isLogin && (
                    <div className="text-sm">
                        <button type="button" onClick={handlePasswordReset} className="font-medium text-blue-600 hover:text-blue-500">
                           Esqueceu a senha?
                        </button>
                    </div>
                )}
              </div>

              <div>
                <button
                  type="submit"
                  className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  {isLogin ? 'Entrar' : 'Cadastrar'}
                </button>
              </div>
            </form>
        </div>
      </div>
    </div>
  );
};

export default Auth;