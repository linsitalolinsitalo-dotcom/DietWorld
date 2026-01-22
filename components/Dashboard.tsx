
import React from 'react';
import { useAuth } from '../hooks/useAuth';
import Spinner from './common/Spinner';

interface Props {
    onNavigate: (view: string, data?: any) => void;
}

const Dashboard: React.FC<Props> = ({ onNavigate }) => {
    const { user } = useAuth();
    
    const getFriendlyName = () => {
        if (user?.displayName) return user.displayName.split(' ')[0];
        if (user?.email) {
            const namePart = user.email.split('@')[0];
            return namePart.charAt(0).toUpperCase() + namePart.slice(1);
        }
        return 'Profissional';
    };

    const userName = getFriendlyName();
    const userInitial = userName.charAt(0).toUpperCase();

    return (
        <div className="max-w-7xl mx-auto">
            <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4">
                <div className="animate-fade-in-down">
                    <h1 className="text-3xl md:text-4xl font-black text-brand-text tracking-tight font-display">
                        Bom dia, <span className="text-brand-primary">{userName}</span>! 
                    </h1>
                    <p className="text-brand-muted mt-2 font-medium">Seu ecossistema de alta performance nutricional.</p>
                </div>
                <div className="flex items-center gap-3 bg-brand-surface p-2 pr-6 rounded-full glass-card premium-shadow">
                    <div className="w-12 h-12 rounded-full bg-brand-primary/10 text-brand-primary flex items-center justify-center font-black text-xl">
                        {userInitial}
                    </div>
                    <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-brand-muted">Assinatura</p>
                        <p className="text-sm font-bold text-brand-text">DietWorld PRO</p>
                    </div>
                </div>
            </header>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
                <DashCard icon="fa-plus-circle" color="text-blue-500" label="Novo Plano" sub="Planejamento Ágil" onClick={() => onNavigate('createPlan')} />
                <DashCard icon="fa-calendar-check" color="text-indigo-500" label="Agenda" sub="Seu Consultório" onClick={() => onNavigate('agenda')} />
                <DashCard icon="fa-users" color="text-rose-500" label="Pacientes" sub="Base de Dados" onClick={() => onNavigate('patients')} />
                <DashCard icon="fa-book-medical" color="text-orange-500" label="Receitas" sub="Sua Biblioteca" onClick={() => onNavigate('recipeLibrary')} />
                <DashCard icon="fa-chart-area" color="text-purple-500" label="Avaliação" sub="Antropometria" onClick={() => onNavigate('avaliacao')} />
                <DashCard icon="fa-pills" color="text-teal-500" label="Prescrição" sub="Manipulados" onClick={() => onNavigate('prescricao')} />
                <DashCard icon="fa-utensils" color="text-amber-500" label="Alimentos" sub="Base TACO v4" onClick={() => onNavigate('foodList')} />
                <DashCard icon="fa-calculator" color="text-emerald-500" label="Cálculos" sub="GET, TMB, Macros" onClick={() => onNavigate('calculations')} />
            </div>
            
            <div className="bg-brand-surface p-12 rounded-[32px] border border-brand-border text-center relative overflow-hidden glass-card premium-shadow group">
                <div className="absolute top-0 left-0 w-full h-1 bg-brand-primary"></div>
                <div className="w-20 h-20 bg-brand-primary/10 text-brand-primary rounded-3xl flex items-center justify-center mx-auto mb-8 transform group-hover:rotate-12 transition-transform">
                    <i className="fas fa-magic text-3xl"></i>
                </div>
                <h3 className="text-2xl font-black text-brand-text mb-3 font-display">Aparência Personalizada</h3>
                <p className="text-brand-muted text-lg max-w-xl mx-auto mb-10 leading-relaxed">Agora você pode mudar o tema do seu DietWorld PRO para combinar com a identidade visual da sua clínica.</p>
                <div className="flex flex-wrap justify-center gap-4">
                    <button onClick={() => onNavigate('settings')} className="bg-brand-primary text-white font-black py-4 px-10 rounded-2xl hover:scale-105 active:scale-95 transition shadow-lg shadow-brand-primary/20">Configurar Tema</button>
                    <button onClick={() => onNavigate('createPlan')} className="bg-brand-surface border border-brand-border text-brand-text font-black py-4 px-10 rounded-2xl hover:bg-brand-bg transition">Novo Plano</button>
                </div>
            </div>
        </div>
    );
};

const DashCard = ({ icon, color, label, sub, onClick }: any) => (
    <div onClick={onClick} className="bg-brand-surface p-6 rounded-[24px] border border-brand-border hover:border-brand-primary/30 hover:shadow-2xl hover:-translate-y-2 transition-all duration-300 cursor-pointer flex flex-col glass-card">
        <div className={`w-14 h-14 bg-brand-bg ${color} rounded-2xl flex items-center justify-center text-2xl mb-6 shadow-inner`}><i className={`fas ${icon}`}></i></div>
        <div className="mt-auto">
            <h2 className="font-black text-brand-text text-xl leading-tight font-display">{label}</h2>
            <p className="text-xs text-brand-muted uppercase font-black tracking-widest mt-1 opacity-60">{sub}</p>
        </div>
    </div>
);

export default Dashboard;
