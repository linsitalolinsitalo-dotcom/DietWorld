
import React, { useState, useEffect } from 'react';
import { getPatientActivities } from '../services/patientActivityService';
import Spinner from '../components/common/Spinner';

interface Props {
    patientId: string;
    nutriId: string;
    patientName: string;
    onBack: () => void;
}

const PatientMonitoring: React.FC<Props> = ({ patientId, nutriId, patientName, onBack }) => {
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        load();
    }, [date]);

    const load = async () => {
        setLoading(true);
        const res = await getPatientActivities(nutriId, patientId, date);
        setData(res);
        setLoading(false);
    };

    return (
        <div className="p-4 md:p-8">
            <div className="flex items-center justify-between mb-8">
                <button onClick={onBack} className="text-gray-500 hover:text-gray-700">
                    <i className="fas fa-arrow-left text-xl"></i>
                </button>
                <h1 className="text-2xl font-bold">Acompanhamento: {patientName}</h1>
                <input 
                    type="date" 
                    value={date} 
                    onChange={e => setDate(e.target.value)}
                    className="p-2 border rounded-lg font-bold text-blue-600"
                />
            </div>

            {loading ? <Spinner /> : (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* METAS */}
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 h-fit">
                        <h2 className="font-bold text-gray-800 mb-6 flex items-center gap-2">
                            <i className="fas fa-tasks text-blue-500"></i> Adesão de Hábitos
                        </h2>
                        <div className="space-y-6">
                            {Object.entries(data.habits).map(([key, habit]: any) => (
                                <div key={key}>
                                    <div className="flex justify-between text-xs font-bold uppercase text-gray-500 mb-2">
                                        <span>{key}</span>
                                        <span>{habit.value} / {habit.target}</span>
                                    </div>
                                    <div className="w-full bg-gray-100 rounded-full h-2">
                                        <div 
                                            className="bg-blue-500 h-2 rounded-full transition-all" 
                                            style={{ width: `${Math.min(((Number(habit.value) || 0) / habit.target) * 100, 100)}%` }}
                                        ></div>
                                    </div>
                                </div>
                            ))}
                            {Object.keys(data.habits).length === 0 && <p className="text-gray-400 italic text-center">Nenhum registro hoje.</p>}
                        </div>
                    </div>

                    {/* DIARIO FOTOS */}
                    <div className="lg:col-span-2 space-y-4">
                        <h2 className="font-bold text-gray-800 mb-2 flex items-center gap-2">
                            <i className="fas fa-camera text-orange-500"></i> Fotos e Notas do Dia
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {Object.entries(data.diary).map(([mealKey, record]: any) => (
                                <div key={mealKey} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                                    {record.photoUrl ? (
                                        <img src={record.photoUrl} className="w-full h-48 object-cover" />
                                    ) : (
                                        <div className="w-full h-48 bg-gray-50 flex items-center justify-center text-gray-300 italic text-sm">Sem foto</div>
                                    )}
                                    <div className="p-4">
                                        <span className="text-[10px] font-black uppercase text-orange-500 bg-orange-50 px-2 py-1 rounded-md">{mealKey}</span>
                                        <p className="mt-3 text-sm text-gray-600 leading-relaxed italic">
                                            {record.note || "Sem anotações."}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                        {Object.keys(data.diary).length === 0 && (
                            <div className="bg-white p-12 text-center rounded-2xl border border-dashed border-gray-200">
                                <i className="fas fa-ghost text-4xl text-gray-200 mb-4"></i>
                                <p className="text-gray-400 font-medium">O paciente ainda não registrou nada hoje.</p>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default PatientMonitoring;
