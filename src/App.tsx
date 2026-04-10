/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, FormEvent } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Calendar as CalendarIcon, 
  Plus, 
  LogOut, 
  CalendarDays, 
  Clock, 
  CheckCircle2, 
  AlertCircle,
  Loader2,
  ExternalLink
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface CalendarEvent {
  id: string;
  summary: string;
  description?: string;
  start: { dateTime?: string; date?: string };
  end: { dateTime?: string; date?: string };
}

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  
  // New event form state
  const [summary, setSummary] = useState("");
  const [clientName, setClientName] = useState("");
  const [professionalName, setProfessionalName] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:00");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());

  useEffect(() => {
    checkAuth();
    
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        toast.success("Conectado com sucesso!");
        checkAuth();
      }
    };
    
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      fetchEvents();
    }
  }, [isAuthenticated]);

  const checkAuth = async () => {
    try {
      const res = await fetch("/api/auth/status");
      const data = await res.json();
      setIsAuthenticated(data.isAuthenticated);
    } catch (error) {
      console.error("Auth check failed:", error);
      setIsAuthenticated(false);
    }
  };

  const handleLogin = async () => {
    try {
      const res = await fetch("/api/auth/url");
      const { url } = await res.json();
      
      const width = 600;
      const height = 700;
      const left = window.screenX + (window.outerWidth - width) / 2;
      const top = window.screenY + (window.outerHeight - height) / 2;
      
      window.open(
        url,
        'google_oauth',
        `width=${width},height=${height},left=${left},top=${top}`
      );
    } catch (error) {
      toast.error("Erro ao iniciar autenticação");
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setIsAuthenticated(false);
    setEvents([]);
    toast.info("Sessão encerrada");
  };

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/calendar/events");
      if (res.ok) {
        const data = await res.json();
        setEvents(data);
      }
    } catch (error) {
      toast.error("Erro ao carregar eventos");
    } finally {
      setLoading(false);
    }
  };

  const handleSchedule = async (e: FormEvent) => {
    e.preventDefault();
    if (!date) return;

    const startDateTime = new Date(date);
    const [startH, startM] = startTime.split(":").map(Number);
    startDateTime.setHours(startH, startM);

    const endDateTime = new Date(date);
    const [endH, endM] = endTime.split(":").map(Number);
    endDateTime.setHours(endH, endM);

    setLoading(true);
    const fullDescription = `Cliente: ${clientName}\nProfissional: ${professionalName}\n\n${description}`;
    
    try {
      const res = await fetch("/api/calendar/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          summary,
          description: fullDescription,
          start: startDateTime.toISOString(),
          end: endDateTime.toISOString(),
        }),
      });

      if (res.ok) {
        toast.success("Evento agendado com sucesso!");
        setIsDialogOpen(false);
        fetchEvents();
        // Reset form
        setSummary("");
        setClientName("");
        setProfessionalName("");
        setDescription("");
      } else {
        toast.error("Erro ao agendar evento");
      }
    } catch (error) {
      toast.error("Erro na requisição");
    } finally {
      setLoading(false);
    }
  };

  if (isAuthenticated === null) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-neutral-50">
        <Loader2 className="w-8 h-8 animate-spin text-neutral-400" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 font-sans selection:bg-neutral-200">
      <Toaster position="top-center" />
      
      {/* Header */}
      <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-md border-b border-neutral-200">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-neutral-900 rounded-lg flex items-center justify-center">
              <CalendarIcon className="w-5 h-5 text-white" />
            </div>
            <h1 className="font-semibold tracking-tight text-lg">Agendador</h1>
          </div>
          
          {isAuthenticated && (
            <Button variant="ghost" size="sm" onClick={handleLogout} className="text-neutral-500 hover:text-neutral-900">
              <LogOut className="w-4 h-4 mr-2" />
              Sair
            </Button>
          )}
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-12">
        {!isAuthenticated ? (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center py-20 text-center"
          >
            <div className="w-20 h-20 bg-neutral-100 rounded-full flex items-center justify-center mb-8">
              <CalendarDays className="w-10 h-10 text-neutral-400" />
            </div>
            <h2 className="text-4xl font-light tracking-tight mb-4">Gerencie seu tempo com facilidade</h2>
            <p className="text-neutral-500 max-w-md mb-10 text-lg">
              Conecte sua conta do Google para visualizar e agendar compromissos diretamente pelo nosso sistema.
            </p>
            <Button size="lg" onClick={handleLogin} className="rounded-full px-8 h-12 text-base shadow-lg shadow-neutral-200">
              Conectar com Google Calendar
            </Button>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            {/* Sidebar / Calendar */}
            <div className="lg:col-span-4 space-y-8">
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-white p-6 rounded-3xl border border-neutral-200 shadow-sm"
              >
                <h2 className="text-sm font-semibold uppercase tracking-widest text-neutral-400 mb-6">Selecione uma Data</h2>
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={setSelectedDate}
                  className="rounded-md border-none w-full flex justify-center"
                  locale={ptBR}
                />
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 }}
              >
                <Dialog open={isDialogOpen} onOpenChange={(open) => {
                  setIsDialogOpen(open);
                  if (open && selectedDate) {
                    setDate(selectedDate);
                  }
                }}>
                  <DialogTrigger asChild>
                    <Button className="w-full justify-start h-14 rounded-2xl text-lg shadow-lg shadow-neutral-200" size="lg">
                      <Plus className="w-6 h-6 mr-3" />
                      Novo Agendamento
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[425px] rounded-2xl">
                    <DialogHeader>
                      <DialogTitle className="text-2xl font-light">Agendar Evento</DialogTitle>
                      <DialogDescription>
                        Preencha os detalhes do seu compromisso para salvar no Google Calendar.
                      </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleSchedule} className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label htmlFor="summary">Título do Serviço</Label>
                        <Input 
                          id="summary" 
                          placeholder="Ex: Corte de Cabelo" 
                          value={summary}
                          onChange={(e) => setSummary(e.target.value)}
                          required
                          className="rounded-lg h-10"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="client">Cliente</Label>
                          <Input 
                            id="client" 
                            placeholder="Nome do cliente" 
                            value={clientName}
                            onChange={(e) => setClientName(e.target.value)}
                            required
                            className="rounded-lg h-10"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="professional">Profissional</Label>
                          <Input 
                            id="professional" 
                            placeholder="Nome do profissional" 
                            value={professionalName}
                            onChange={(e) => setProfessionalName(e.target.value)}
                            required
                            className="rounded-lg h-10"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="description">Observações (Opcional)</Label>
                        <Input 
                          id="description" 
                          placeholder="Detalhes adicionais..." 
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                          className="rounded-lg h-10"
                        />
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2 flex flex-col">
                          <Label>Data</Label>
                          <Popover>
                            <PopoverTrigger asChild>
                              <Button
                                variant={"outline"}
                                className={`w-full justify-start text-left font-normal h-11 rounded-lg ${!date && "text-muted-foreground"}`}
                              >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {date ? format(date, "PPP", { locale: ptBR }) : <span>Selecione</span>}
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                              <Calendar
                                mode="single"
                                selected={date}
                                onSelect={setDate}
                                initialFocus
                              />
                            </PopoverContent>
                          </Popover>
                        </div>
                        <div className="space-y-2">
                          <Label>Horário Início</Label>
                          <Input 
                            type="time" 
                            value={startTime}
                            onChange={(e) => setStartTime(e.target.value)}
                            className="h-11 rounded-lg"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label>Horário Término</Label>
                        <Input 
                          type="time" 
                          value={endTime}
                          onChange={(e) => setEndTime(e.target.value)}
                          className="h-11 rounded-lg"
                        />
                      </div>

                      <DialogFooter>
                        <Button type="submit" disabled={loading} className="w-full h-11 rounded-lg">
                          {loading ? <Loader2 className="animate-spin mr-2" /> : "Confirmar Agendamento"}
                        </Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 }}
                className="p-6 bg-white rounded-2xl border border-neutral-200 shadow-sm"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-green-50 rounded-full flex items-center justify-center">
                    <CheckCircle2 className="w-5 h-5 text-green-600" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-neutral-400 uppercase tracking-wider">Status</p>
                    <p className="font-medium">Conectado</p>
                  </div>
                </div>
                <p className="text-sm text-neutral-500">
                  Sua conta está sincronizada com o Google Calendar. Eventos criados aqui aparecerão em todos os seus dispositivos.
                </p>
              </motion.div>
            </div>

            {/* Main Content / Events List */}
            <div className="lg:col-span-8">
              <div className="flex flex-col gap-6 mb-8">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-3xl font-light tracking-tight">
                      {selectedDate ? format(selectedDate, "d 'de' MMMM", { locale: ptBR }) : "Agendamentos"}
                    </h2>
                    <p className="text-neutral-500 mt-1">
                      {selectedDate ? format(selectedDate, "EEEE", { locale: ptBR }) : "Selecione um dia no calendário"}
                    </p>
                  </div>
                  <Button variant="ghost" size="sm" onClick={fetchEvents} disabled={loading} className="text-neutral-500">
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Atualizar"}
                  </Button>
                </div>
                
                <div className="relative">
                  <Input 
                    placeholder="Filtrar por cliente ou profissional..." 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 h-12 rounded-xl border-neutral-200 bg-white shadow-sm"
                  />
                  <CalendarDays className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-400" />
                </div>
              </div>

              <ScrollArea className="h-[calc(100vh-320px)] pr-4">
                <div className="space-y-4">
                  <AnimatePresence mode="popLayout">
                    {events.filter(event => {
                      // Filter by selected date
                      if (!selectedDate) return true;
                      const eventDate = event.start.dateTime ? new Date(event.start.dateTime) : new Date(event.start.date!);
                      const isSameDay = 
                        eventDate.getDate() === selectedDate.getDate() &&
                        eventDate.getMonth() === selectedDate.getMonth() &&
                        eventDate.getFullYear() === selectedDate.getFullYear();
                      
                      if (!isSameDay) return false;

                      // Filter by search term
                      const searchLower = searchTerm.toLowerCase();
                      const summaryMatch = event.summary?.toLowerCase().includes(searchLower);
                      const descriptionMatch = event.description?.toLowerCase().includes(searchLower);
                      return summaryMatch || descriptionMatch;
                    }).length > 0 ? (
                      events.filter(event => {
                        if (!selectedDate) return true;
                        const eventDate = event.start.dateTime ? new Date(event.start.dateTime) : new Date(event.start.date!);
                        const isSameDay = 
                          eventDate.getDate() === selectedDate.getDate() &&
                          eventDate.getMonth() === selectedDate.getMonth() &&
                          eventDate.getFullYear() === selectedDate.getFullYear();
                        
                        if (!isSameDay) return false;

                        const searchLower = searchTerm.toLowerCase();
                        const summaryMatch = event.summary?.toLowerCase().includes(searchLower);
                        const descriptionMatch = event.description?.toLowerCase().includes(searchLower);
                        return summaryMatch || descriptionMatch;
                      }).map((event, index) => (
                        <motion.div
                          key={event.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.95 }}
                          transition={{ delay: index * 0.05 }}
                        >
                          <Card className="group hover:border-neutral-400 transition-all duration-300 border-neutral-200 shadow-none rounded-2xl overflow-hidden">
                            <CardHeader className="pb-3 flex flex-row items-start justify-between space-y-0">
                              <div className="space-y-1">
                                <CardTitle className="text-lg font-medium group-hover:text-neutral-900 transition-colors">
                                  {event.summary}
                                </CardTitle>
                                <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1">
                                  <CardDescription className="flex items-center gap-1.5">
                                    <Clock className="w-3.5 h-3.5" />
                                    {event.start.dateTime ? (
                                      <>
                                        {format(new Date(event.start.dateTime), "d 'de' MMM", { locale: ptBR })} às {" "}
                                        {format(new Date(event.start.dateTime), "HH:mm")}
                                      </>
                                    ) : (
                                      format(new Date(event.start.date!), "d 'de' MMM", { locale: ptBR })
                                    )}
                                  </CardDescription>
                                  
                                  {event.description?.includes("Cliente:") && (
                                    <CardDescription className="flex items-center gap-1.5 text-neutral-600">
                                      <span className="font-semibold text-[10px] uppercase tracking-wider text-neutral-400">Cliente:</span>
                                      {event.description.split('\n')[0].replace('Cliente: ', '')}
                                    </CardDescription>
                                  )}
                                  
                                  {event.description?.includes("Profissional:") && (
                                    <CardDescription className="flex items-center gap-1.5 text-neutral-600">
                                      <span className="font-semibold text-[10px] uppercase tracking-wider text-neutral-400">Prof:</span>
                                      {event.description.split('\n')[1].replace('Profissional: ', '')}
                                    </CardDescription>
                                  )}
                                </div>
                              </div>
                              <div className="w-10 h-10 rounded-full border border-neutral-100 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                <ExternalLink className="w-4 h-4 text-neutral-400" />
                              </div>
                            </CardHeader>
                            {event.description && (
                              <CardContent className="pb-4">
                                <p className="text-sm text-neutral-500 line-clamp-2">
                                  {event.description.includes("Cliente:") 
                                    ? event.description.split('\n\n').slice(1).join('\n\n') 
                                    : event.description}
                                </p>
                              </CardContent>
                            )}
                          </Card>
                        </motion.div>
                      ))
                    ) : !loading ? (
                      <div className="flex flex-col items-center justify-center py-20 text-center bg-white rounded-3xl border border-dashed border-neutral-200">
                        <AlertCircle className="w-10 h-10 text-neutral-300 mb-4" />
                        <p className="text-neutral-500">Nenhum evento encontrado para os próximos dias.</p>
                      </div>
                    ) : null}
                  </AnimatePresence>
                </div>
              </ScrollArea>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="py-12 border-t border-neutral-200 mt-20">
        <div className="max-w-5xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <p className="text-sm text-neutral-400">
            © 2026 Agendador Inteligente. Desenvolvido com Google Calendar API.
          </p>
          <div className="flex items-center gap-6">
            <a href="#" className="text-xs font-medium uppercase tracking-widest text-neutral-400 hover:text-neutral-900 transition-colors">Termos</a>
            <a href="#" className="text-xs font-medium uppercase tracking-widest text-neutral-400 hover:text-neutral-900 transition-colors">Privacidade</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
