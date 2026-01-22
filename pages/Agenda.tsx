
import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { db } from '../services/firebase';
import { ref, onValue } from 'firebase/database';
import { PacienteCadastro, Agendamento, AppointmentType, AppointmentStatus } from '../types';
import { saveAgendamento, getAgendamentosByProfissional, deleteAgendamento, updateAgendamentoStatus } from '../services/agendaService';
import Spinner from '../components/common/Spinner';

interface Props {
    onNavigate: (view: string) => void;
}

const DAYS_OF_WEEK = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

const Agenda: React.FC<Props> = ({ onNavigate }) => {
    const { user } = useAuth();
    
    const [loading, setLoading] = useState(true);
    const [currentDate, setCurrentDate] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isReminderModalOpen, setIsReminderModalOpen] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    
    const [patients, setPatients] = useState<PacienteCadastro[]>([]);
    const [appointments, setAppointments] = useState<Agendamento[]>([]);
    
    const [formPatientId, setFormPatientId] = useState('');
    const [formTime, setFormTime] = useState('09:00');
    const [formType, setFormType] = useState<AppointmentType>('presencial');
    const [formReason, setFormReason] = useState('');
    const [formNotes, setFormNotes] = useState('');
    const [editingId, setEditingId] = useState<string | null>(null);
    const [activeAppointment, setActiveAppointment] = useState<Agendamento | null>(null);

    useEffect(() => {
        if (!user?.uid) return;
        
        const patientsRef = ref(db, `pacientes/${user.uid}`);
        const unsubscribePatients = onValue(patientsRef, (snapshot) => {
            const data: PacienteCadastro[] = [];
            if (snapshot.exists()) {
                snapshot.forEach((c) => data.push({ id: c.key!, ...c.val() }));
            }
            data.sort((a, b) => a.nome.localeCompare(b.nome));
            setPatients(data);
        }, (err) => {
            console.error("Erro de permissão ao buscar pacientes:", err);
        });

        loadAppointments();
        
        return () => unsubscribePatients();
    }, [user]);

    const loadAppointments = async () => {
        if (!user?.uid) return;
        try {
            const data = await getAgendamentosByProfissional(user.uid);
            setAppointments(data);
        } catch (error) {
            console.error("Erro ao buscar agendamentos:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleOpenModal = (agendamento?: Agendamento) => {
        if (agendamento) {
            setIsEditing(true);
            setEditingId(agendamento.id!);
            setFormPatientId(agendamento.idPaciente);
            const date = new Date(agendamento.dataHora);
            setFormTime(date.toTimeString().slice(0, 5));
            setFormType(agendamento.tipo);
            setFormReason(agendamento.motivo);
            setFormNotes(agendamento.observacoes || '');
            setSelectedDate(date);
        } else {
            setIsEditing(false);
            setEditingId(null);
            setFormPatientId('');
            setFormTime('09:00');
            setFormType('presencial');
            setFormReason('');
            setFormNotes('');
        }
        setIsModalOpen(true);
    };

    const handleSave = async () => {
        if (!user?.uid || !formPatientId || !formTime) {
            alert("Preencha os campos obrigatórios.");
            return;
        }

        const [hours, minutes] = formTime.split(':').map(Number);
        const appointmentDate = new Date(selectedDate);
        appointmentDate.setHours(hours, minutes, 0, 0);

        const patientName = patients.find(p => p.id === formPatientId)?.nome || 'Paciente';

        const payload: Agendamento = {
            id: editingId || undefined,
            idProfissional: user.uid,
            idPaciente: formPatientId,
            nomePaciente: patientName,
            dataHora: appointmentDate.getTime(),
            motivo: formReason,
            tipo: formType,
            status: isEditing ? (appointments.find(a => a.id === editingId)?.status || 'pendente') : 'pendente',
            observacoes: formNotes
        };

        try {
            await saveAgendamento(payload);
            await loadAppointments();
            setIsModalOpen(false);
        } catch (error) {
            console.error("Erro ao salvar agendamento:", error);
            alert("Erro ao salvar agendamento.");
        }
    };

    const sendWhatsApp = (template: 'confirm' | 'remind' | 'post') => {
        if (!activeAppointment) return;
        
        const patient = patients.find(p => p.id === activeAppointment.idPaciente);
        if (!patient?.whatsapp) {
            alert("Paciente não possui WhatsApp cadastrado.");
            return;
        }

        const dataStr = new Date(activeAppointment.dataHora).toLocaleDateString();
        const horaStr = new Date(activeAppointment.dataHora).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        
        let message = "";
        switch(template) {
            case 'confirm':
                message = `Olá ${patient.nome}, confirmamos sua consulta para o dia ${dataStr} às ${horaStr}. Nos vemos em breve!`;
                break;
            case 'remind':
                message = `Olá ${patient.nome}, passando para lembrar da nossa consulta marcada para amanhã, dia ${dataStr} às ${horaStr}.`;
                break;
            case 'post':
                message = `Oi ${patient.nome}, como você está se sentindo após a nossa consulta? Alguma dúvida sobre o novo plano alimentar?`;
                break;
        }

        const link = `https://wa.me/55${patient.whatsapp}?text=${encodeURIComponent(message)}`;
        window.open(link, '_blank');
        setIsReminderModalOpen(false);
    };

    const getDaysInMonth = (date: Date) => {
        const year = date.getFullYear();
        const month = date.getMonth();
        const days = new Date(year, month + 1, 0).getDate();
        const firstDay = new Date(year, month, 1).getDay();
        return { days, firstDay };
    };

    const { days, firstDay } = getDaysInMonth(currentDate);
    const calendarDays = Array.from({ length: days }, (_, i) => i + 1);
    const blanks = Array.from({ length: firstDay }, (_, i) => i);

    const changeMonth = (offset: number) => {
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + offset, 1));
    };

    const getAppointmentsForDay = (day: number) => {
        return appointments.filter(a => {
            const date = new Date(a.dataHora);
            return date.getDate() === day && 
                   date.getMonth() === currentDate.getMonth() && 
                   date.getFullYear() === currentDate.getFullYear();
        });
    };

    const selectedDayAppointments = appointments.filter(a => {
        const date = new Date(a.dataHora);
        return date.getDate() === selectedDate.getDate() && 
               date.getMonth() === selectedDate.getMonth() && 
               date.getFullYear() === selectedDate.getFullYear();
    });

    if (loading) return <Spinner />;

    return (
        <div className="p-4 md:p-8 h-full flex flex-col">
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center">
                    <button onClick={() => onNavigate('dashboard')} className="mr-4 text-gray-500 hover:text-gray-700">
                        <i className="fas fa-arrow-left text-xl"></i>
                    </button>
                    <h1 className="text-3xl font-bold text-gray-800 uppercase tracking-tighter">Agenda</h1>
                </div>
            </div>

            <div className="flex flex-col lg:flex-row gap-8 h-full">
                
                <div className="lg:w-2/3 bg-white p-6 rounded-xl shadow-md border border-gray-100">
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-xl font-bold text-gray-700 capitalize">
                            {MONTHS[currentDate.getMonth()]} {currentDate.getFullYear()}
                        </h2>
                        <div className="flex gap-2">
                            <button onClick={() => changeMonth(-1)} className="p-2 hover:bg-gray-100 rounded-full"><i className="fas fa-chevron-left"></i></button>
                            <button onClick={() => changeMonth(1)} className="p-2 hover:bg-gray-100 rounded-full"><i className="fas fa-chevron-right"></i></button>
                        </div>
                    </div>

                    <div className="grid grid-cols-7 gap-2 mb-2">
                        {DAYS_OF_WEEK.map(day => (
                            <div key={day} className="text-center text-xs font-bold text-gray-400 uppercase py-2">
                                {day}
                            </div>
                        ))}
                    </div>

                    <div className="grid grid-cols-7 gap-2">
                        {blanks.map(b => <div key={`blank-${b}`} className="h-24"></div>)}
                        
                        {calendarDays.map(day => {
                            const dayApps = getAppointmentsForDay(day);
                            const isSelected = selectedDate.getDate() === day && selectedDate.getMonth() === currentDate.getMonth();
                            const isToday = new Date().getDate() === day && new Date().getMonth() === currentDate.getMonth() && new Date().getFullYear() === currentDate.getFullYear();

                            return (
                                <div 
                                    key={day}
                                    onClick={() => setSelectedDate(new Date(currentDate.getFullYear(), currentDate.getMonth(), day))}
                                    className={`h-24 border rounded-lg p-2 cursor-pointer transition-all hover:shadow-md flex flex-col justify-between
                                        ${isSelected ? 'border-blue-500 ring-1 ring-blue-500 bg-blue-50' : 'border-gray-100 bg-white'}
                                        ${isToday ? 'bg-blue-50/30' : ''}
                                    `}
                                >
                                    <span className={`text-sm font-bold w-6 h-6 flex items-center justify-center rounded-full ${isToday ? 'bg-blue-600 text-white' : 'text-gray-700'}`}>
                                        {day}
                                    </span>
                                    <div className="flex flex-col gap-1 overflow-hidden">
                                        {dayApps.slice(0, 2).map(app => (
                                            <div key={app.id} className={`text-[10px] truncate px-1 rounded ${app.status === 'cancelado' ? 'line-through text-gray-400' : 'bg-indigo-100 text-indigo-800'}`}>
                                                {new Date(app.dataHora).toTimeString().slice(0, 5)} {app.nomePaciente.split(' ')[0]}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                <div className="lg:w-1/3 flex flex-col">
                    <div className="bg-white p-6 rounded-xl shadow-md border border-gray-100 flex-1 relative">
                        <div className="flex justify-between items-center mb-6">
                            <div>
                                <h3 className="text-lg font-bold text-gray-800">{selectedDate.getDate()} de {MONTHS[selectedDate.getMonth()]}</h3>
                                <p className="text-sm text-gray-500">{selectedDayAppointments.length} compromissos</p>
                            </div>
                        </div>

                        <div className="space-y-4 overflow-y-auto max-h-[500px] pr-2 pb-20">
                            {selectedDayAppointments.length === 0 ? (
                                <div className="text-center py-10 text-gray-400">
                                    <i className="fas fa-calendar-day text-4xl mb-3 opacity-30"></i>
                                    <p>Agenda livre.</p>
                                </div>
                            ) : (
                                selectedDayAppointments.sort((a,b) => a.dataHora - b.dataHora).map(app => (
                                    <div 
                                        key={app.id} 
                                        className="p-4 rounded-lg shadow-sm border border-gray-100 bg-gray-50 hover:bg-white transition-all group"
                                    >
                                        <div className="flex justify-between items-start mb-2">
                                            <div className="font-bold text-lg">{new Date(app.dataHora).toTimeString().slice(0, 5)}</div>
                                            <div className="flex gap-1">
                                                <button 
                                                    onClick={() => { setActiveAppointment(app); setIsReminderModalOpen(true); }}
                                                    className="w-8 h-8 rounded-full bg-green-50 text-green-600 flex items-center justify-center hover:bg-green-600 hover:text-white transition-colors"
                                                    title="Enviar lembrete WhatsApp"
                                                >
                                                    <i className="fab fa-whatsapp"></i>
                                                </button>
                                                <button onClick={() => handleOpenModal(app)} className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center hover:bg-blue-600 hover:text-white transition-colors">
                                                    <i className="fas fa-edit text-xs"></i>
                                                </button>
                                            </div>
                                        </div>
                                        <div className="font-bold text-sm text-gray-800">{app.nomePaciente}</div>
                                        <div className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                                            <i className="fas fa-info-circle"></i> {app.motivo || "Sem motivo especificado"}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>

                        <button 
                            onClick={() => handleOpenModal()}
                            className="absolute bottom-6 right-6 w-14 h-14 bg-blue-600 text-white rounded-full shadow-lg hover:bg-blue-700 hover:scale-105 transition-all flex items-center justify-center text-2xl z-10"
                        >
                            <i className="fas fa-plus"></i>
                        </button>
                    </div>
                </div>
            </div>

            {/* MODAL AGENDAMENTO */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-fade-in-down">
                        <div className="bg-gray-50 p-4 border-b flex justify-between items-center">
                            <h3 className="font-bold text-gray-800">{isEditing ? 'Editar Consulta' : 'Nova Consulta'}</h3>
                            <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600"><i className="fas fa-times"></i></button>
                        </div>
                        <div className="p-6 space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Paciente</label>
                                <select 
                                    value={formPatientId}
                                    onChange={(e) => setFormPatientId(e.target.value)}
                                    className="w-full p-3 border rounded-lg bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                                >
                                    <option value="">Selecione...</option>
                                    {patients.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}
                                </select>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Data</label>
                                    <input type="text" value={selectedDate.toLocaleDateString()} disabled className="w-full p-3 border rounded-lg bg-gray-50 text-gray-500" />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Horário</label>
                                    <input type="time" value={formTime} onChange={(e) => setFormTime(e.target.value)} className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Motivo</label>
                                <input type="text" value={formReason} onChange={(e) => setFormReason(e.target.value)} placeholder="Ex: Avaliação Inicial" className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
                            </div>
                            <button onClick={handleSave} className="w-full bg-blue-600 text-white font-bold py-3 rounded-lg hover:bg-blue-700 shadow-md transition-all">Salvar Agendamento</button>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL LEMBRETES WHATSAPP */}
            {isReminderModalOpen && activeAppointment && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden animate-bounce-in">
                        <div className="p-6">
                            <h3 className="text-xl font-bold text-gray-800 mb-2">Enviar Mensagem</h3>
                            <p className="text-xs text-gray-500 mb-6">Escolha o modelo de mensagem para enviar para <b>{activeAppointment.nomePaciente}</b></p>
                            
                            <div className="space-y-3">
                                <button 
                                    onClick={() => sendWhatsApp('confirm')}
                                    className="w-full text-left p-4 rounded-xl border border-gray-100 hover:bg-blue-50 hover:border-blue-200 transition-all group"
                                >
                                    <p className="text-sm font-bold text-gray-700 group-hover:text-blue-700">Confirmar Consulta</p>
                                    <p className="text-[10px] text-gray-400 mt-1">Envia data e hora confirmando o agendamento.</p>
                                </button>
                                
                                <button 
                                    onClick={() => sendWhatsApp('remind')}
                                    className="w-full text-left p-4 rounded-xl border border-gray-100 hover:bg-orange-50 hover:border-orange-200 transition-all group"
                                >
                                    <p className="text-sm font-bold text-gray-700 group-hover:text-orange-700">Lembrar (Um dia antes)</p>
                                    <p className="text-[10px] text-gray-400 mt-1">Envia um lembrete amigável para amanhã.</p>
                                </button>

                                <button 
                                    onClick={() => sendWhatsApp('post')}
                                    className="w-full text-left p-4 rounded-xl border border-gray-100 hover:bg-green-50 hover:border-green-200 transition-all group"
                                >
                                    <p className="text-sm font-bold text-gray-700 group-hover:text-green-700">Feedback Pós-Consulta</p>
                                    <p className="text-[10px] text-gray-400 mt-1">Pergunta como o paciente está após a sessão.</p>
                                </button>
                            </div>

                            <button 
                                onClick={() => setIsReminderModalOpen(false)}
                                className="w-full mt-6 py-3 text-sm font-bold text-gray-400 hover:text-gray-600 transition-colors"
                            >
                                Cancelar
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Agenda;
