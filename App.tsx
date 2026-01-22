
import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { ThemeProvider } from './context/ThemeContext'; // Import
import Auth from './components/Auth';
import Dashboard from './components/Dashboard';
import MyPlans from './components/MyPlans';
import PlanViewer from './components/PlanViewer';
import Spinner from './components/common/Spinner';
import { signOut } from 'firebase/auth';
import { auth } from './services/firebase';
import { AppView } from './types';
import FoodList from './components/FoodList';
import PlanCreator from './pages/NewPlan'; 
import Calculations from './pages/Calculations';
import Anamnese from './pages/Anamnese';
import PatientsList from './pages/PatientsList';
import NewPatient from './pages/NewPatient';
import DiaryManager from './pages/DiaryManager';
import Avaliacao from './pages/Avaliacao';
import Prescricao from './pages/Prescricao';
import Agenda from './pages/Agenda';
import ShoppingList from './pages/ShoppingList';
import PatientPortal from './pages/PatientPortal';
import PatientMonitoring from './pages/PatientMonitoring';
import RecipeLibrary from './pages/RecipeLibrary';
import SettingsAppearance from './pages/SettingsAppearance'; // Novo

const AddFoodForm = () => <div className="p-8 text-center text-gray-500">Formulário de cadastro de alimento em desenvolvimento.</div>;

const VIEW_STORAGE_KEY = 'dietworld_pro_current_view';

const AppContent: React.FC = () => {
    const { user, loading } = useAuth();
    const [currentView, setCurrentView] = useState<AppView>(() => {
        const saved = localStorage.getItem(VIEW_STORAGE_KEY);
        return (saved as AppView) || 'dashboard';
    });
    const [viewData, setViewData] = useState<any>(null);

    useEffect(() => {
        if (user) {
            localStorage.setItem(VIEW_STORAGE_KEY, currentView);
        }
    }, [currentView, user]);

    const handleNavigate = (view: string, data: any = null) => {
        setCurrentView(view as AppView);
        setViewData(data);
    };

    const handleLogout = async () => {
        try {
            await signOut(auth);
            localStorage.removeItem(VIEW_STORAGE_KEY);
            setCurrentView('dashboard');
        } catch (error) {
            console.error('Error signing out: ', error);
        }
    };
    
    if (loading) {
        return <div className="h-screen w-screen flex justify-center items-center bg-brand-bg"><Spinner /></div>;
    }

    if (!user) {
        return <Auth />;
    }
    
    const renderView = () => {
        switch (currentView) {
            case 'dashboard':
                return <Dashboard onNavigate={handleNavigate} />;
            case 'myPlans':
                return <MyPlans onNavigate={handleNavigate} />;
            case 'viewPlan':
                return <PlanViewer plan={viewData} onBack={() => handleNavigate('myPlans')} onNavigate={handleNavigate} />;
            case 'createPlan':
            case 'editPlan':
                return <PlanCreator onNavigate={handleNavigate} data={viewData} />;
            case 'foodList':
                return <FoodList onNavigate={handleNavigate} />;
            case 'calculations':
                return <Calculations onNavigate={handleNavigate} />;
            case 'anamnese':
                return <Anamnese onNavigate={handleNavigate} />;
            case 'patients':
                return <PatientsList onNavigate={handleNavigate} />;
            case 'newPatient':
                return <NewPatient onNavigate={handleNavigate} />;
            case 'diary':
                return <DiaryManager onNavigate={handleNavigate} data={viewData} />;
            case 'avaliacao':
                 return <Avaliacao onNavigate={handleNavigate} />;
            case 'prescricao':
                 return <Prescricao onNavigate={handleNavigate} />;
            case 'agenda':
                 return <Agenda onNavigate={handleNavigate} />;
            case 'shoppingList':
                 return <ShoppingList onNavigate={handleNavigate} data={viewData} />;
            case 'recipeLibrary':
                 return <RecipeLibrary onNavigate={handleNavigate} />;
            case 'settings':
                 return <SettingsAppearance onNavigate={handleNavigate} />;
            case 'patientPortal':
                 return <PatientPortal 
                            patientId={viewData.patientId} 
                            nutriId={user.uid} 
                            patientName={viewData.patientName} 
                            onBack={() => handleNavigate('patients')} 
                        />;
            case 'patientMonitoring':
                 return <PatientMonitoring 
                            patientId={viewData.patientId} 
                            nutriId={user.uid} 
                            patientName={viewData.patientName} 
                            onBack={() => handleNavigate('patients')} 
                        />;
            default:
                return <Dashboard onNavigate={handleNavigate} />;
        }
    };
    
    const navItemClass = (view: AppView | AppView[]) => {
        const isActive = Array.isArray(view) ? view.includes(currentView) : currentView === view;
        return `px-4 py-2 rounded-xl text-sm font-bold transition-all duration-200 ${isActive ? 'bg-brand-primary text-white premium-shadow' : 'text-brand-muted hover:text-brand-primary hover:bg-brand-primary/5'}`;
    };

    const isPatientPortal = currentView === 'patientPortal';

    return (
        <div className="min-h-screen bg-brand-bg transition-colors duration-300">
            {!isPatientPortal && (
                <nav className="bg-brand-surface border-b border-brand-border sticky top-0 z-40 print:hidden transition-colors duration-300">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="flex items-center justify-between h-20">
                            <div className="flex items-center cursor-pointer group" onClick={() => handleNavigate('dashboard')}>
                                <div className="flex items-center text-brand-primary text-3xl mr-3 transform group-hover:scale-110 transition-transform">
                                    <i className="fas fa-leaf"></i>
                                </div>
                                <span className="font-black text-2xl tracking-tighter text-brand-text">DietWorld <span className="text-brand-primary">PRO</span></span>
                            </div>
                            <div className="flex items-center">
                            <div className="hidden xl:block">
                                    <div className="ml-10 flex items-baseline space-x-1">
                                        <button onClick={() => handleNavigate('dashboard')} className={navItemClass('dashboard')}>Dashboard</button>
                                        <button onClick={() => handleNavigate('agenda')} className={navItemClass('agenda')}>Agenda</button>
                                        <button onClick={() => handleNavigate('myPlans')} className={navItemClass(['myPlans', 'viewPlan', 'createPlan', 'editPlan', 'shoppingList'])}>Planos</button>
                                        <button onClick={() => handleNavigate('recipeLibrary')} className={navItemClass('recipeLibrary')}>Receitas</button>
                                        <button onClick={() => handleNavigate('patients')} className={navItemClass(['patients', 'newPatient', 'patientMonitoring'])}>Pacientes</button>
                                        <button onClick={() => handleNavigate('settings')} className={navItemClass('settings')} title="Aparência"><i className="fas fa-palette"></i></button>
                                    </div>
                                </div>
                            <button onClick={handleLogout} className="ml-6 flex items-center text-brand-muted hover:text-red-500 font-bold text-sm transition-colors p-2">
                                    <i className="fas fa-sign-out-alt text-lg"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                </nav>
            )}
            <main>
                <div className={`${isPatientPortal ? 'p-0' : 'max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8 animate-fade-in'}`}>
                    {renderView()}
                </div>
            </main>
        </div>
    );
};

const App: React.FC = () => {
    return (
        <AuthProvider>
            <ThemeProvider>
                <AppContent />
            </ThemeProvider>
        </AuthProvider>
    );
};

export default App;
