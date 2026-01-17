import React, { useState, useEffect, useMemo } from 'react';
import { 
  Plus, 
  FileText, 
  Clock, 
  Truck, 
  ArrowLeft, 
  Save, 
  Download,
  Construction,
  ChevronRight,
  Sparkles,
  Camera,
  Trash2,
  Calendar,
  Coffee,
  Hash
} from 'lucide-react';
import { WorkLog, MachineType, WorkPhoto } from './types';
import { PhotoUpload } from './components/PhotoUpload';
import { calculateDuration, formatDateDisplay } from './utils/timeUtils';
import { analyzeChallan } from './services/geminiService';
import { jsPDF } from 'jspdf';

const Header: React.FC = () => (
  <header className="bg-black border-b border-zinc-800 sticky top-0 z-50">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="flex justify-between items-center h-16">
        <div className="flex items-center gap-3">
          <div className="bg-red-600 p-2 rounded-lg shadow-lg flex items-center justify-center">
            <span className="text-black font-black text-xl leading-none">K</span>
          </div>
          <h1 className="text-xl font-black text-white tracking-tighter uppercase italic">KODAK</h1>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold bg-red-900/30 text-red-500 border border-red-500/30 px-2 py-0.5 rounded-full uppercase tracking-widest">Operator Active</span>
        </div>
      </div>
    </div>
  </header>
);

const App: React.FC = () => {
  const [logs, setLogs] = useState<WorkLog[]>(() => {
    const saved = localStorage.getItem('heavy_logs');
    return saved ? JSON.parse(saved) : [];
  });
  const [view, setView] = useState<'list' | 'add' | 'detail'>('list');
  const [selectedLogId, setSelectedLogId] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Form State
  const [machineType, setMachineType] = useState<MachineType>('JCB');
  const [challanNo, setChallanNo] = useState('');
  const [client, setClient] = useState('');
  const [location, setLocation] = useState('');
  const [workDate, setWorkDate] = useState(new Date().toISOString().slice(0, 10));
  const [inTime, setInTime] = useState("08:00");
  const [outTime, setOutTime] = useState('');
  const [lunchH, setLunchH] = useState(1);
  const [lunchM, setLunchM] = useState(0);
  const [notes, setNotes] = useState('');
  const [inPhoto, setInPhoto] = useState<string[]>([]);
  const [outPhoto, setOutPhoto] = useState<string[]>([]);
  const [workPhotos, setWorkPhotos] = useState<string[]>([]);
  const [challanPhotos, setChallanPhotos] = useState<string[]>([]);

  const currentDuration = useMemo(() => {
    return calculateDuration(workDate, inTime, outTime || null, lunchH, lunchM);
  }, [workDate, inTime, outTime, lunchH, lunchM]);

  useEffect(() => {
    localStorage.setItem('heavy_logs', JSON.stringify(logs));
  }, [logs]);

  const resetForm = () => {
    setMachineType('JCB');
    setChallanNo('');
    setClient('');
    setLocation('');
    setWorkDate(new Date().toISOString().slice(0, 10));
    setInTime("08:00");
    setOutTime('');
    setLunchH(1);
    setLunchM(0);
    setNotes('');
    setInPhoto([]);
    setOutPhoto([]);
    setWorkPhotos([]);
    setChallanPhotos([]);
  };

  const handleAddLog = () => {
    if (!challanNo || !client) {
      alert("Please enter Challan Number and Client Name");
      return;
    }
    const duration = calculateDuration(workDate, inTime, outTime || null, lunchH, lunchM);
    const photos: WorkPhoto[] = [
      ...inPhoto.map(url => ({ id: Math.random().toString(), url, type: 'in' as const, timestamp: Date.now() })),
      ...outPhoto.map(url => ({ id: Math.random().toString(), url, type: 'out' as const, timestamp: Date.now() })),
      ...workPhotos.map(url => ({ id: Math.random().toString(), url, type: 'work' as const, timestamp: Date.now() })),
      ...challanPhotos.map(url => ({ id: Math.random().toString(), url, type: 'challan' as const, timestamp: Date.now() })),
    ];
    const newLog: WorkLog = {
      id: Date.now().toString(),
      machineType,
      challanNumber: challanNo,
      clientName: client,
      siteLocation: location,
      workDate,
      inTime,
      outTime: outTime || null,
      lunchHours: lunchH,
      lunchMinutes: lunchM,
      totalHours: duration,
      notes,
      photos,
      createdAt: Date.now()
    };
    setLogs([newLog, ...logs]);
    resetForm();
    setView('list');
  };

  const handleUpdateOutTime = (logId: string) => {
    const now = new Date().toTimeString().slice(0, 5);
    setLogs(logs.map(log => {
      if (log.id === logId) {
        return {
          ...log,
          outTime: now,
          totalHours: calculateDuration(log.workDate, log.inTime, now, log.lunchHours, log.lunchMinutes)
        };
      }
      return log;
    }));
  };

  const exportToPDF = (log: WorkLog) => {
    const doc = new jsPDF();
    const margin = 10;
    const contentMargin = 20;
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    
    const drawBorder = () => {
      doc.setDrawColor(0);
      doc.setLineWidth(1.5);
      doc.rect(5, 5, pageWidth - 10, pageHeight - 10);
    };

    // Page 1: Content
    drawBorder();
    let y = 30;

    doc.setFontSize(26);
    doc.setTextColor(226, 26, 26); // Kodak Red
    doc.setFont("helvetica", "bold");
    doc.text('KODAK WORK REPORT', contentMargin, y);
    y += 15;

    doc.setTextColor(0, 0, 0);
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text(`CHALLAN NO: ${log.challanNumber}`, contentMargin, y);
    y += 10;
    doc.setFont("helvetica", "normal");
    doc.text(`Machine: ${log.machineType}`, contentMargin, y);
    y += 10;
    doc.text(`Client: ${log.clientName}`, contentMargin, y);
    doc.text(`Location: ${log.siteLocation}`, 120, y);
    y += 15;

    doc.setDrawColor(200);
    doc.line(contentMargin, y, pageWidth - contentMargin, y);
    y += 10;

    doc.text(`Work Date: ${formatDateDisplay(log.workDate)}`, contentMargin, y);
    y += 10;
    doc.text(`Start Time: ${log.inTime}`, contentMargin, y);
    doc.text(`End Time: ${log.outTime || '---'}`, 120, y);
    y += 10;
    doc.text(`Lunch Break: ${log.lunchHours}h ${log.lunchMinutes}m`, contentMargin, y);
    y += 15;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text(`TOTAL WORKING HOURS: ${log.totalHours} HRS`, contentMargin, y);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(12);
    y += 20;

    if (log.notes) {
      doc.setFont("helvetica", "bold");
      doc.text('Job Description/Notes:', contentMargin, y);
      y += 8;
      doc.setFont("helvetica", "normal");
      const splitNotes = doc.splitTextToSize(log.notes, pageWidth - (contentMargin * 2));
      doc.text(splitNotes, contentMargin, y);
    }

    // Page 2: Photos (Single Page)
    if (log.photos.length > 0) {
      doc.addPage();
      drawBorder();
      y = 20;
      doc.setFontSize(18);
      doc.setFont("helvetica", "bold");
      doc.text('ATTACHED EVIDENCE PHOTOS', pageWidth / 2, y, { align: 'center' });
      y += 15;

      const imgWidth = 85;
      const imgHeight = 60;
      const gap = 5;

      log.photos.forEach((photo, index) => {
        const row = Math.floor(index / 2);
        const col = index % 2;
        
        const xPos = contentMargin + (col * (imgWidth + gap));
        const currentY = y + (row * (imgHeight + 15));

        if (currentY + imgHeight < pageHeight - 15) {
          try {
            doc.addImage(photo.url, 'JPEG', xPos, currentY, imgWidth, imgHeight);
            doc.setFontSize(8);
            doc.setFont("helvetica", "normal");
            doc.text(`${photo.type.toUpperCase()} PHOTO`, xPos + 2, currentY + imgHeight + 5);
          } catch (e) {
            console.error(e);
          }
        }
      });
    }

    const filename = `KODAK_Report_${log.challanNumber}_${log.workDate}.pdf`;
    doc.save(filename);
  };

  const selectedLog = logs.find(l => l.id === selectedLogId);

  return (
    <div className="min-h-screen pb-20 bg-black text-white">
      <Header />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {view === 'list' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-black text-white uppercase tracking-tighter italic">Working Records</h2>
                <p className="text-sm text-zinc-500">Inventory of heavy machinery operations.</p>
              </div>
              <button onClick={() => setView('add')} className="bg-red-600 hover:bg-red-700 text-white font-bold px-5 py-2.5 rounded-xl shadow-lg uppercase text-sm tracking-widest flex items-center gap-2 transition-all active:scale-95">
                <Plus size={18} /> Add Record
              </button>
            </div>
            {logs.length === 0 ? (
              <div className="text-center py-20 bg-zinc-900/30 rounded-3xl border border-zinc-800">
                <Truck className="mx-auto text-zinc-700 mb-4" size={48} />
                <h3 className="text-white font-bold">No records found</h3>
                <button onClick={() => setView('add')} className="mt-4 text-red-500 font-bold uppercase text-xs">Start First Entry</button>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {logs.map(log => (
                  <div key={log.id} onClick={() => { setSelectedLogId(log.id); setView('detail'); }} className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-5 hover:border-red-600 cursor-pointer flex flex-col h-full shadow-lg group transition-all">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex items-center gap-2">
                        <div className={`p-2 rounded-lg ${log.machineType === 'JCB' ? 'bg-red-900/30 text-red-500' : 'bg-zinc-800 text-zinc-300'}`}>
                          {log.machineType === 'JCB' ? <Construction size={18} /> : <Truck size={18} />}
                        </div>
                        <div>
                          <span className="text-[10px] font-bold uppercase text-zinc-500">{log.machineType}</span>
                          <h4 className="font-bold text-white truncate max-w-[120px]">{log.challanNumber}</h4>
                        </div>
                      </div>
                      {!log.outTime && <span className="text-[9px] font-bold bg-red-600 px-2 py-0.5 rounded-full animate-pulse uppercase">IN WORK</span>}
                    </div>
                    <div className="space-y-2 mb-4 flex-grow">
                      <div className="flex items-center gap-2 text-sm text-zinc-400">
                        <Calendar size={14} className="text-red-600" />
                        <span className="text-white">{formatDateDisplay(log.workDate)}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <Clock size={14} className="text-zinc-500" />
                        <span className="text-red-500 font-bold">{log.totalHours} Hrs</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-4 border-t border-zinc-800 mt-auto">
                      <span className="text-[10px] text-zinc-600 font-bold uppercase truncate max-w-[150px]">{log.clientName}</span>
                      <ChevronRight size={16} className="text-zinc-700 group-hover:text-red-500 group-hover:translate-x-1 transition-all" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {view === 'add' && (
          <div className="max-w-2xl mx-auto">
            <button onClick={() => setView('list')} className="flex items-center gap-2 text-zinc-500 hover:text-white mb-6 uppercase text-xs tracking-widest font-bold transition-colors">
              <ArrowLeft size={16} /> Records List
            </button>
            <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 sm:p-8 space-y-8 shadow-2xl">
              <h2 className="text-2xl font-black uppercase tracking-tighter italic">New Work Log</h2>

              <div className="flex p-1 bg-black rounded-2xl border border-zinc-800">
                <button onClick={() => setMachineType('JCB')} className={`flex-1 py-3 px-4 rounded-xl font-bold uppercase text-xs tracking-widest transition-all ${machineType === 'JCB' ? 'bg-red-600 shadow-lg' : 'text-zinc-600 hover:text-zinc-400'}`}>JCB</button>
                <button onClick={() => setMachineType('Tractor')} className={`flex-1 py-3 px-4 rounded-xl font-bold uppercase text-xs tracking-widest transition-all ${machineType === 'Tractor' ? 'bg-red-600 shadow-lg' : 'text-zinc-600 hover:text-zinc-400'}`}>Tractor</button>
              </div>

              <div className="bg-zinc-950 p-4 rounded-2xl border border-red-900/20">
                <div className="flex justify-between mb-3"><Sparkles className="text-red-500" size={18} /><span className="text-xs font-bold text-red-500 uppercase">AI Challan Scan</span></div>
                <PhotoUpload label="Scan Challan for Auto-Fill" type="challan" photos={challanPhotos} onAdd={(url) => { setChallanPhotos([url]); analyzeChallan(url).then(data => { if(data){ setChallanNo(data.challanNumber || ''); setClient(data.clientName || ''); setLocation(data.siteLocation || ''); }}); }} onRemove={() => setChallanPhotos([])} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-zinc-500 uppercase ml-1">Challan No.</label>
                  <input type="text" value={challanNo} onChange={(e) => setChallanNo(e.target.value.toUpperCase())} placeholder="C-12345" className="w-full px-4 py-3 bg-black border border-zinc-800 rounded-xl focus:ring-2 focus:ring-red-600 outline-none text-white placeholder:text-zinc-800" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-zinc-500 uppercase ml-1">Client Name</label>
                  <input type="text" value={client} onChange={(e) => setClient(e.target.value)} placeholder="Customer Name" className="w-full px-4 py-3 bg-black border border-zinc-800 rounded-xl focus:ring-2 focus:ring-red-600 outline-none text-white placeholder:text-zinc-800" />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-zinc-500 uppercase ml-1">Location</label>
                <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Site Address" className="w-full px-4 py-3 bg-black border border-zinc-800 rounded-xl focus:ring-2 focus:ring-red-600 outline-none text-white placeholder:text-zinc-800" />
              </div>

              <div className="p-4 bg-black border border-zinc-800 rounded-2xl space-y-4">
                <div className="flex items-center gap-2 text-xs font-bold text-zinc-500 uppercase"><Calendar size={14} /> Work Date</div>
                <input type="date" value={workDate} onChange={(e) => setWorkDate(e.target.value)} className="w-full px-4 py-3 bg-zinc-900 border border-zinc-800 rounded-xl [color-scheme:dark]" />
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-zinc-600 uppercase flex gap-2"><Clock size={12} /> In Time</label>
                    <input type="time" value={inTime} onChange={(e) => setInTime(e.target.value)} className="w-full px-4 py-3 bg-zinc-900 border border-zinc-800 rounded-xl [color-scheme:dark]" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-zinc-600 uppercase flex gap-2"><Clock size={12} /> Out Time</label>
                    <input type="time" value={outTime} onChange={(e) => setOutTime(e.target.value)} className="w-full px-4 py-3 bg-zinc-900 border border-zinc-800 rounded-xl [color-scheme:dark]" />
                  </div>
                </div>
              </div>

              <div className="p-4 bg-zinc-900/50 border border-zinc-800 rounded-2xl space-y-4">
                <div className="flex items-center gap-2 text-xs font-bold text-zinc-500 uppercase"><Coffee size={14} /> Lunch Break</div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] text-zinc-600 uppercase">Hours</label>
                    <input type="number" min="0" value={lunchH} onChange={(e) => setLunchH(parseInt(e.target.value) || 0)} className="w-full px-4 py-3 bg-black border border-zinc-800 rounded-xl text-white" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] text-zinc-600 uppercase">Minutes</label>
                    <input type="number" min="0" max="59" value={lunchM} onChange={(e) => setLunchM(parseInt(e.target.value) || 0)} className="w-full px-4 py-3 bg-black border border-zinc-800 rounded-xl text-white" />
                  </div>
                </div>
              </div>

              <div className="bg-red-600/10 border border-red-600/30 p-5 rounded-2xl flex items-center justify-between">
                <div>
                  <div className="text-[10px] font-bold text-zinc-500 uppercase">Final Working Hours</div>
                  <div className="text-2xl font-black">{currentDuration} <span className="text-sm text-red-500">HRS</span></div>
                </div>
                <Clock className="text-red-600 opacity-50" size={32} />
              </div>

              <div className="space-y-6">
                <PhotoUpload label="In-Time Photo" type="in" photos={inPhoto} onAdd={(url) => setInPhoto([url])} onRemove={() => setInPhoto([])} />
                <PhotoUpload label="Working Photos" type="work" photos={workPhotos} multiple onAdd={(url) => setWorkPhotos([...workPhotos, url])} onRemove={(idx) => setWorkPhotos(workPhotos.filter((_, i) => i !== idx))} />
                <PhotoUpload label="Out-Time Photo" type="out" photos={outPhoto} onAdd={(url) => setOutPhoto([url])} onRemove={() => setOutPhoto([])} />
              </div>

              <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Describe work done..." className="w-full px-4 py-3 bg-black border border-zinc-800 rounded-xl text-white outline-none resize-none placeholder:text-zinc-800" />

              <button onClick={handleAddLog} className="w-full bg-red-600 text-white font-bold py-4 rounded-2xl shadow-xl uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-red-700 transition-all active:scale-95">
                <Save size={20} /> Confirm & Save
              </button>
            </div>
          </div>
        )}

        {view === 'detail' && selectedLog && (
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="flex justify-between items-center flex-wrap gap-4">
              <button onClick={() => setView('list')} className="flex items-center gap-2 text-zinc-500 hover:text-white uppercase text-xs font-bold tracking-widest transition-colors"><ArrowLeft size={16} /> Return</button>
              <div className="flex gap-2">
                <button onClick={() => exportToPDF(selectedLog)} className="bg-white text-black px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-widest flex items-center gap-2 hover:bg-zinc-200 transition-all shadow-lg"><Download size={16} /> Export PDF</button>
                <button onClick={() => { if(confirm("Permanently delete this record?")) { setLogs(logs.filter(l => l.id !== selectedLog.id)); setView('list'); }}} className="bg-red-600/10 text-red-600 px-4 py-2 rounded-xl text-xs font-bold border border-red-600/20 uppercase tracking-widest hover:bg-red-600 hover:text-white transition-all"><Trash2 size={16} /></button>
              </div>
            </div>

            <div className="bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden shadow-2xl relative">
              <div className="h-2 bg-red-600" />
              <div className="p-6 sm:p-8 space-y-8">
                <div className="flex justify-between items-start flex-wrap gap-4">
                  <div>
                    <h2 className="text-4xl font-black uppercase tracking-tighter text-white">{selectedLog.challanNumber}</h2>
                    <p className="text-zinc-500 font-bold uppercase tracking-widest text-[10px] mt-1">{selectedLog.machineType} • {selectedLog.siteLocation || 'ONSITE'}</p>
                  </div>
                  <div className="bg-black p-4 rounded-2xl border border-zinc-800 text-center min-w-[120px] shadow-inner">
                    <div className="text-[10px] font-bold text-red-500 uppercase mb-1">Total Duty</div>
                    <div className="text-2xl font-black text-white">{selectedLog.totalHours} <span className="text-xs text-zinc-500">HRS</span></div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-black p-5 rounded-2xl border border-zinc-800 flex items-center gap-3">
                    <Calendar className="text-red-600" size={20} />
                    <div>
                      <div className="text-[10px] font-bold text-zinc-500 uppercase">Work Date</div>
                      <div className="font-bold text-lg text-white">{formatDateDisplay(selectedLog.workDate)}</div>
                    </div>
                  </div>
                  <div className="bg-black p-5 rounded-2xl border border-zinc-800 flex items-center gap-3">
                    <Coffee className="text-red-600" size={20} />
                    <div>
                      <div className="text-[10px] font-bold text-zinc-500 uppercase">Lunch Break</div>
                      <div className="font-bold text-lg text-white">{selectedLog.lunchHours}h {selectedLog.lunchMinutes}m</div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-black p-5 rounded-2xl border border-zinc-800 border-l-4 border-l-red-600">
                    <div className="text-[10px] font-bold text-zinc-500 uppercase mb-1 flex items-center gap-2"><Clock size={12} /> Start Time</div>
                    <div className="font-bold text-xl text-white">{selectedLog.inTime}</div>
                  </div>
                  <div className="bg-black p-5 rounded-2xl border border-zinc-800 border-l-4 border-l-zinc-700">
                    <div className="text-[10px] font-bold text-zinc-500 uppercase mb-1 flex items-center gap-2"><Clock size={12} /> End Time</div>
                    {selectedLog.outTime ? (
                      <div className="font-bold text-xl text-white">{selectedLog.outTime}</div>
                    ) : (
                      <div className="flex items-center justify-between">
                        <span className="text-red-600 text-xs font-black animate-pulse uppercase tracking-widest">Ongoing</span>
                        <button onClick={() => handleUpdateOutTime(selectedLog.id)} className="text-[10px] bg-red-600 text-white px-3 py-2 rounded-lg font-bold uppercase tracking-widest shadow-lg hover:bg-red-700 transition-all">Finish Now</button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center gap-2"><FileText size={18} className="text-red-600" /><h3 className="font-bold uppercase text-xs text-white">Project Details</h3></div>
                  <div className="bg-black p-6 rounded-2xl border border-zinc-800 space-y-4 shadow-inner">
                    <div className="flex justify-between items-center border-b border-zinc-900 pb-4">
                      <span className="text-zinc-500 text-xs font-bold uppercase tracking-widest">Client</span>
                      <span className="font-bold text-white uppercase">{selectedLog.clientName}</span>
                    </div>
                    {selectedLog.notes && (
                      <div className="text-sm text-zinc-400 leading-relaxed italic border-l-2 border-red-600 pl-4 py-1">
                        {selectedLog.notes}
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="flex items-center gap-2"><Camera size={18} className="text-red-600" /><h3 className="font-bold uppercase text-xs text-white">Visual Records</h3></div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {selectedLog.photos.map(photo => (
                      <div key={photo.id} className="aspect-square rounded-2xl overflow-hidden border border-zinc-800 bg-black group relative shadow-lg">
                        <img src={photo.url} className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-all duration-500" />
                        <div className="absolute bottom-0 left-0 right-0 bg-black/80 backdrop-blur-sm p-1.5 text-[8px] font-black uppercase text-center text-red-500 border-t border-zinc-800">{photo.type}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;