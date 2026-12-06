import React, { useEffect, useRef, useState } from 'react';
import {
  Plus,
  Search,
  Download,
  Trash2,
  Edit3,
  FolderOpen,
  UserCheck,
  LogOut,
  AlertTriangle,
  Check,
  Menu,
  X,
  Smartphone,
  Tablet,
  Monitor,
  QrCode,
  Wifi,
  Send,
  Camera,
  FileText,
  Image as ImageIcon,
} from 'lucide-react';
import {
  AttendanceRecord,
  AttendancePhoto,
  PhotoCategory,
  MaterialCatalogItem,
  WorkshopSettings,
  BudgetLineCategory,
  CorporateDeviceSession,
  DeviceFormFactor,
  RealtimeSyncEvent,
  JuliaDepartmentData,
  DepartmentId,
  ClientRecord,
  ProposalTier,
  ReformComponentDecisionKey,
} from './types';
import {
  auth,
  onAuthStateChanged,
  signInWithGoogle,
  signOutUser,
  syncAttendanceToFirestore,
  loadAttendancesFromFirestore,
  subscribeToFirestoreAttendances,
  deleteAttendanceFromFirestore,
  deleteAllAttendancesFromFirestore,
  syncMaterialToFirestore,
  User,
} from './firebase';
import { AttendanceWorkspace } from './components/AttendanceWorkspace';
import { ManufacturingWorkspace } from './components/ManufacturingWorkspace';
import { calculateBudgetSummary, formatCurrencyBRL, formatMissingText } from './utils/calculations';
import {
  DESK_LABELS,
  ATTENDANCE_STAGE_LABELS,
  NEGOTIATION_RESULT_LABELS,
  deriveAttendanceStage,
  getLiveNegotiationResult,
} from './utils/attendanceLifecycle';
import {
  generateInternalReportPdf,
  generateClientReportPdf,
  generateShoppingListPdf,
} from './utils/pdfGenerator';
import { ResilientImage } from './components/ResilientImage';
import { CastrosLogo } from './components/CastrosLogo';
import { CorporateSyncModal, PWAInstallButton } from './components/CorporateSyncModal';
import { AgentsControlPanel } from './components/AgentsControlPanel';
import { DepartmentsHub } from './components/DepartmentsHub';
import { OfficeDesksHub } from './components/OfficeDesksHub';
import { RawMaterialsAndPricing } from './components/RawMaterialsAndPricing';
import { getOrCreateDeviceIdentity, usePWAInstall } from './hooks/usePWAInstall';
import { AgentPortrait, PortraitUploadModal } from './components/AgentPortrait';
import { AgentVoiceSettingsPanel } from './components/AgentVoiceSettingsPanel';
import { ManualAjuda } from './components/ManualAjuda';
import { OFFICE_DESKS } from './utils/officeDefaults';

type MenuTab =
  | 'painel'
  | 'escritorio'
  | 'atendimentos'
  | 'agentes'
  | 'clientes'
  | 'materiais'
  | 'relatorios'
  | 'manual'
  | 'configuracoes';

async function createCompressedThumbnail(fileOrDataUrl: File | string): Promise<{
  fullDataUrl: string;
  thumbnailDataUrl: string;
  mimeType: string;
}> {
  const fullDataUrl: string =
    typeof fileOrDataUrl === 'string'
      ? fileOrDataUrl
      : await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error('Falha ao ler arquivo de imagem.'));
          reader.readAsDataURL(fileOrDataUrl);
        });

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const maxThumb = 320;
        let w = img.naturalWidth || 320;
        let h = img.naturalHeight || 240;
        if (w > maxThumb || h > maxThumb) {
          if (w > h) {
            h = Math.round((h * maxThumb) / w);
            w = maxThumb;
          } else {
            w = Math.round((w * maxThumb) / h);
            h = maxThumb;
          }
        }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, w, h);
          const thumb = canvas.toDataURL('image/jpeg', 0.65);
          resolve({
            fullDataUrl,
            thumbnailDataUrl: thumb,
            mimeType: 'image/jpeg',
          });
          return;
        }
      } catch {
        // fallback
      }
      resolve({
        fullDataUrl,
        thumbnailDataUrl: fullDataUrl.slice(0, 35000),
        mimeType: 'image/jpeg',
      });
    };
    img.onerror = () =>
      resolve({
        fullDataUrl,
        thumbnailDataUrl: '',
        mimeType: 'image/jpeg',
      });
    img.src = fullDataUrl;
  });
}

const REQUEST_TYPE_LABELS: Record<string, string> = {
  reforma: 'Reforma',
  fabricacao_nova: 'Fabricação nova',
  compra_produto: 'Compra de produto pronto',
  acompanhamento: 'Acompanhamento',
  reclamacao: 'Reclamação',
};

export default function App() {
  const [activeTab, setActiveTab] = useState<MenuTab>('painel');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  // Qual mesa abrir no Escritório de Mesas quando se navega até lá a partir de um
  // cartão específico do Painel (ex.: "Abrir mesa" da Helena) — sem isso, o Escritório
  // sempre reabria na última mesa vista, não na que a pessoa clicou.
  const [pendingDeskId, setPendingDeskId] = useState<DepartmentId | null>(null);

  // Firebase Auth User
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Persistent Data State
  const [attendances, setAttendances] = useState<AttendanceRecord[]>([]);
  // Espelha `attendances` em uma ref para leitura síncrona dentro de handlers
  // assíncronos (ex.: upload de várias fotos em sequência) — sem isso, cada
  // chamada de handleUploadPhotoFile leria um `activeAttendance.photos`
  // desatualizado (capturado no fechamento da função) e sobrescreveria as
  // fotos já salvas pelas chamadas anteriores do mesmo lote.
  const attendancesRef = useRef<AttendanceRecord[]>(attendances);
  useEffect(() => {
    attendancesRef.current = attendances;
  }, [attendances]);
  const [activeAttendanceId, setActiveAttendanceId] = useState<string | null>(
    () => localStorage.getItem('active_attendance_id')
  );
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [isAddClientFormOpen, setIsAddClientFormOpen] = useState(false);
  const [newClientName, setNewClientName] = useState('');
  const [newClientPhone, setNewClientPhone] = useState('');
  const [newClientEmail, setNewClientEmail] = useState('');
  const [isSavingNewClient, setIsSavingNewClient] = useState(false);
  const [addClientError, setAddClientError] = useState<string | null>(null);

  const handleCreateClientManually = async () => {
    if (!newClientName.trim()) {
      setAddClientError('Informe o nome do cliente.');
      return;
    }
    setIsSavingNewClient(true);
    setAddClientError(null);
    try {
      const res = await fetch('/api/clients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newClientName.trim(),
          phone: newClientPhone.trim() || undefined,
          email: newClientEmail.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.client) {
        setAddClientError(data.error || 'Erro ao cadastrar cliente.');
        return;
      }
      setClients((prev) => {
        const idx = prev.findIndex((c) => c.id === data.client.id);
        if (idx === -1) return [data.client, ...prev];
        const copy = [...prev];
        copy[idx] = data.client;
        return copy;
      });
      setNewClientName('');
      setNewClientPhone('');
      setNewClientEmail('');
      setIsAddClientFormOpen(false);
    } catch {
      setAddClientError('Erro de rede ao cadastrar cliente.');
    } finally {
      setIsSavingNewClient(false);
    }
  };

  useEffect(() => {
    if (activeAttendanceId) {
      localStorage.setItem('active_attendance_id', activeAttendanceId);
    } else {
      localStorage.removeItem('active_attendance_id');
    }
  }, [activeAttendanceId]);
  const [materials, setMaterials] = useState<MaterialCatalogItem[]>([]);
  const [settings, setSettings] = useState<WorkshopSettings>({
    workshopName: 'Castros Interiores',
    responsibleDefaultName: '',
    phoneWhatsapp: '(91) 98556-9841',
    cityState: '',
    aiModel: 'claude-sonnet-5',
  });
  const [juliaData, setJuliaData] = useState<JuliaDepartmentData | null>(null);

  // Server & AI status
  const [isLoadingStore, setIsLoadingStore] = useState(true);
  const [geminiConfigured, setGeminiConfigured] = useState(true);
  const [whatsappDiagnostics, setWhatsappDiagnostics] = useState<{
    config: { webhookSecret: boolean; apiKey: boolean; fromNumber: boolean };
    webhookCallbackPath: string;
    integrationStatus: { state: string; lastCheckedAt?: string; errorMessage?: string; accountLabel?: string } | null;
    lastEvent: {
      receivedAt: string;
      signatureStatus: string;
      entryCount: number;
      messagesFound: number;
      messagesProcessed: number;
      messagesDuplicated: number;
      attendanceIdsTouched: string[];
      errorMessage?: string;
      firestoreSyncError?: string;
    } | null;
    recentEvents: Array<{
      id: string;
      receivedAt: string;
      signatureStatus: string;
      messagesFound: number;
      messagesProcessed: number;
      messagesDuplicated: number;
      errorMessage?: string;
      firestoreSyncError?: string;
    }>;
    firestoreBackup?: { bytes: number; limitBytes: number; percentUsed: number; nearLimit: boolean; critical: boolean };
    juliaDataBackup?: { bytes: number; limitBytes: number; percentUsed: number; nearLimit: boolean; critical: boolean };
  } | null>(null);
  const [isVerifyingWhatsApp, setIsVerifyingWhatsApp] = useState(false);
  const [isVerifyingInstagram, setIsVerifyingInstagram] = useState(false);
  const [isVerifyingFacebook, setIsVerifyingFacebook] = useState(false);
  const [isSavingWhatsappTemplate, setIsSavingWhatsappTemplate] = useState(false);
  const [whatsappTemplateNameInput, setWhatsappTemplateNameInput] = useState('');
  const [whatsappTemplateLanguageInput, setWhatsappTemplateLanguageInput] = useState('pt_BR');
  const [whatsappTemplateHasImageHeaderInput, setWhatsappTemplateHasImageHeaderInput] = useState(false);
  const [whatsappTemplateBodyVariableNameInput, setWhatsappTemplateBodyVariableNameInput] = useState('');
  const [testTemplatePhoneInput, setTestTemplatePhoneInput] = useState('');
  const [isTestingWhatsappTemplate, setIsTestingWhatsappTemplate] = useState(false);
  const [testWhatsappTemplateResult, setTestWhatsappTemplateResult] = useState<
    { ok: true; externalId?: string } | { ok: false; error: string } | null
  >(null);
  const [isSaving, setIsSaving] = useState(false);
  const [lastSavedSuccessAt, setLastSavedSuccessAt] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isAnalyzingDefects, setIsAnalyzingDefects] = useState(false);
  const [isAnalyzingReuse, setIsAnalyzingReuse] = useState(false);
  const [isPreparingMaterialsList, setIsPreparingMaterialsList] = useState(false);
  const [isSendingPurchaseRequest, setIsSendingPurchaseRequest] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [portraitUploadTarget, setPortraitUploadTarget] = useState<DepartmentId | 'office-cover' | null>(null);
  const [isUploadingPortrait, setIsUploadingPortrait] = useState(false);

  // Search & Filter states
  const [attendanceSearch, setAttendanceSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('TODOS');
  const [clientSearch, setClientSearch] = useState('');
  // Aba de situação do atendimento (ver deriveAttendanceStage) — "Ativos" é a aba
  // padrão: atendimentos encerrados saem da lista padrão, mas continuam
  // disponíveis em "Encerrados"/"Todos", nunca excluídos.
  const [attendanceStageTab, setAttendanceStageTab] = useState<'ativos' | 'aguardando_retorno' | 'encerrados' | 'todos'>(
    'ativos'
  );

  // Materials Catalog Form
  const [newMatName, setNewMatName] = useState('');
  const [newMatCategory, setNewMatCategory] = useState<BudgetLineCategory>('Material');
  const [newMatUnit, setNewMatUnit] = useState('m');
  const [newMatCostReais, setNewMatCostReais] = useState('');
  const [newMatSupplier, setNewMatSupplier] = useState('');
  const [editingMaterialId, setEditingMaterialId] = useState<string | null>(null);

  // Corporate Multi-Device & PWA State
  const initialIdentity = getOrCreateDeviceIdentity();
  const [deviceId] = useState<string>(initialIdentity.deviceId);
  const [deviceFormFactor, setDeviceFormFactor] = useState<DeviceFormFactor>(
    initialIdentity.formFactor
  );
  const [stationName, setStationName] = useState<string>(initialIdentity.stationName);
  const [connectedDevices, setConnectedDevices] = useState<CorporateDeviceSession[]>([]);
  const [sseConnected, setSseConnected] = useState<boolean>(false);
  const [sharedAppUrl, setSharedAppUrl] = useState<string>('');
  const [syncModalOpen, setSyncModalOpen] = useState<boolean>(false);
  const [realtimeNotice, setRealtimeNotice] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState<boolean>(false);
  const { isInstalled, isOnline } = usePWAInstall();

  const handleUpdateDeviceIdentity = (
    newFactor: DeviceFormFactor,
    newStation: string
  ) => {
    setDeviceFormFactor(newFactor);
    setStationName(newStation);
    try {
      window.localStorage.setItem('castros_form_factor', newFactor);
      window.localStorage.setItem('castros_station_name', newStation);
    } catch {
      // ignore
    }
  };

  // Track Firebase Auth + Live Firestore Subscription
  useEffect(() => {
    let unsubFirestore: (() => void) | null = null;
    const unsub = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      setAuthReady(true);
      if (unsubFirestore) {
        unsubFirestore();
        unsubFirestore = null;
      }
      if (user && user.emailVerified) {
        try {
          const firestoreRecords = await loadAttendancesFromFirestore();
          if (firestoreRecords.length > 0) {
            setAttendances((prev) => {
              const merged = new Map<string, AttendanceRecord>();
              prev.forEach((a) => merged.set(a.id, a));
              firestoreRecords.forEach((a) => {
                const existing = merged.get(a.id);
                if (
                  !existing ||
                  new Date(a.updatedAt).getTime() >= new Date(existing.updatedAt).getTime()
                ) {
                  merged.set(a.id, a);
                }
              });
              return Array.from(merged.values()).sort(
                (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
              );
            });
          }
          unsubFirestore = subscribeToFirestoreAttendances((liveRecords) => {
            if (liveRecords.length > 0) {
              setAttendances((prev) => {
                const merged = new Map<string, AttendanceRecord>();
                prev.forEach((a) => merged.set(a.id, a));
                liveRecords.forEach((a) => {
                  const existing = merged.get(a.id);
                  if (
                    !existing ||
                    new Date(a.updatedAt).getTime() >= new Date(existing.updatedAt).getTime()
                  ) {
                    merged.set(a.id, a);
                  }
                });
                return Array.from(merged.values()).sort(
                  (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
                );
              });
            }
          });
        } catch (err) {
          console.error('Aviso ao sincronizar atendimentos do Firestore:', err);
        }
      }
    });
    return () => {
      unsub();
      if (unsubFirestore) unsubFirestore();
    };
  }, []);

  // Load Persistent Server Store on mount
  useEffect(() => {
    async function fetchInitialData() {
      setIsLoadingStore(true);
      try {
        const [statusRes, storeRes] = await Promise.all([
          fetch('/api/status'),
          fetch('/api/store'),
        ]);
        if (statusRes.ok) {
          const statusData = await statusRes.json();
          setGeminiConfigured(Boolean(statusData.geminiConfigured));
          if (statusData.appUrl) {
            setSharedAppUrl(statusData.appUrl);
          }
          if (Array.isArray(statusData.devices)) {
            setConnectedDevices(statusData.devices);
          }
        }
        if (storeRes.ok) {
          const storeData = await storeRes.json();
          if (Array.isArray(storeData.attendances)) {
            const normalized = storeData.attendances.map((a: any) => ({
              ...a,
              clientName: a.clientName || 'não informado',
              clientPhone: a.clientPhone || 'não informado',
              furnitureType: a.furnitureType || 'Sofá',
            }));
            setAttendances(normalized);
            if (normalized.length > 0) {
              const persistedId = localStorage.getItem('active_attendance_id');
              if (persistedId && normalized.some((a: any) => a.id === persistedId)) {
                setActiveAttendanceId(persistedId);
              } else {
                setActiveAttendanceId(null);
              }
            }
          }
          if (Array.isArray(storeData.materials)) {
            setMaterials(storeData.materials);
          }
          if (Array.isArray(storeData.clients)) {
            setClients(storeData.clients);
          }
          if (storeData.settings) {
            setSettings(storeData.settings);
          }
          if (storeData.juliaData) {
            setJuliaData(storeData.juliaData);
          }
          if (Array.isArray(storeData.devices)) {
            setConnectedDevices(storeData.devices);
          }
        }
      } catch (err) {
        setSaveError(
          err instanceof Error
            ? err.message
            : 'Falha ao carregar dados do servidor.'
        );
      } finally {
        setIsLoadingStore(false);
      }
    }
    fetchInitialData();
  }, []);

  // Diagnóstico do WhatsApp — só busca quando a aba de Configurações está aberta
  // (leitura barata, sem chamada de rede externa no próprio servidor).
  const fetchWhatsappDiagnostics = async () => {
    try {
      const res = await fetch('/api/whatsapp/diagnostics');
      if (res.ok) {
        const data = await res.json();
        setWhatsappDiagnostics(data);
      }
    } catch {
      // silencioso — o painel mostra "não foi possível carregar" se ficar null
    }
  };
  useEffect(() => {
    if (activeTab === 'configuracoes') {
      fetchWhatsappDiagnostics();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const handleVerifyWhatsAppConnection = async () => {
    setIsVerifyingWhatsApp(true);
    try {
      await fetch('/api/whatsapp/diagnostics/verify-connection', { method: 'POST' });
      await fetchWhatsappDiagnostics();
    } finally {
      setIsVerifyingWhatsApp(false);
    }
  };

  const handleVerifyIntegrationConnection = async (channel: 'instagram' | 'facebook') => {
    const setVerifying = channel === 'instagram' ? setIsVerifyingInstagram : setIsVerifyingFacebook;
    setVerifying(true);
    try {
      const res = await fetch(`/api/integrations/${channel}/verify-connection`, { method: 'POST' });
      const data = await res.json();
      if (data.ok && data.result) {
        setSettings((prev) => ({
          ...prev,
          integrations: { ...prev.integrations, [channel]: data.result },
        }));
      }
    } finally {
      setVerifying(false);
    }
  };

  const handleSaveWhatsappBroadcastTemplate = async () => {
    if (!whatsappTemplateNameInput.trim()) return;
    setIsSavingWhatsappTemplate(true);
    try {
      const res = await fetch('/api/settings/julia-whatsapp-template', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: whatsappTemplateNameInput.trim(),
          languageCode: whatsappTemplateLanguageInput.trim() || 'pt_BR',
          hasImageHeader: whatsappTemplateHasImageHeaderInput,
          bodyVariableName: whatsappTemplateBodyVariableNameInput.trim() || undefined,
          actorName: currentUser?.displayName || currentUser?.email || undefined,
        }),
      });
      const data = await res.json();
      if (data.ok && data.juliaWhatsappBroadcastTemplate) {
        setSettings((prev) => ({
          ...prev,
          juliaWhatsappBroadcastTemplate: data.juliaWhatsappBroadcastTemplate,
        }));
      }
    } finally {
      setIsSavingWhatsappTemplate(false);
    }
  };

  const handleTestWhatsappTemplate = async () => {
    if (!testTemplatePhoneInput.trim()) return;
    setIsTestingWhatsappTemplate(true);
    setTestWhatsappTemplateResult(null);
    try {
      const res = await fetch('/api/julia/test-whatsapp-template', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: testTemplatePhoneInput.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setTestWhatsappTemplateResult({ ok: true, externalId: data.externalId });
      } else {
        setTestWhatsappTemplateResult({ ok: false, error: data.error || 'Falha ao enviar o teste.' });
      }
    } catch (err) {
      setTestWhatsappTemplateResult({
        ok: false,
        error: err instanceof Error ? err.message : 'Erro de rede ao enviar o teste.',
      });
    } finally {
      setIsTestingWhatsappTemplate(false);
    }
  };

  const activeAttendance =
    attendances.find((a) => a.id === activeAttendanceId) || null;

  // Protege uma navegação local recém-feita (ex.: acabou de criar um atendimento na
  // mesa da Carla) contra ser sobrescrita por um evento attendance:focus que chegue
  // logo em seguida de outro aparelho (ex.: alguém clicou "Abrir nos 3 Aparelhos" em
  // outro atendimento por perto) — sem desativar o recurso de sincronização em si.
  const recentLocalNavigationRef = useRef<{ id: string; at: number } | null>(null);
  const focusAttendanceLocally = (id: string | null) => {
    recentLocalNavigationRef.current = id ? { id, at: Date.now() } : null;
    setActiveAttendanceId(id);
  };

  // Real-time Server-Sent Events (SSE) connection across Computador, Tablet, and Celular
  useEffect(() => {
    const queryParams = new URLSearchParams({
      deviceId,
      formFactor: deviceFormFactor,
      stationName,
      standalone: String(isInstalled),
    });

    const es = new EventSource(`/api/events?${queryParams.toString()}`);

    es.onopen = () => {
      setSseConnected(true);
    };

    es.onerror = () => {
      setSseConnected(false);
    };

    es.onmessage = (evt) => {
      try {
        const data = JSON.parse(evt.data) as RealtimeSyncEvent;
        if (data.devices) {
          setConnectedDevices(data.devices);
        }

        const isFromOtherDevice =
          data.sourceDeviceId && data.sourceDeviceId !== deviceId;

        if (data.type === 'attendance:created' && data.attendance) {
          const incoming = data.attendance;
          setAttendances((prev) => {
            if (prev.some((a) => a.id === incoming.id)) {
              return prev.map((a) => (a.id === incoming.id ? incoming : a));
            }
            return [incoming, ...prev];
          });
          if (isFromOtherDevice) {
            setActiveAttendanceId(incoming.id);
            setRealtimeNotice(
              `Novo atendimento ${incoming.attendanceNumber} criado em ${
                data.sourceStationName || 'outro aparelho'
              }`
            );
            setTimeout(() => setRealtimeNotice(null), 5000);
          }
        } else if (data.type === 'attendance:updated' && data.attendance) {
          const incoming = data.attendance;
          setAttendances((prev) => {
            const exists = prev.some((a) => a.id === incoming.id);
            if (!exists) return [incoming, ...prev];
            return prev.map((a) => (a.id === incoming.id ? incoming : a));
          });
          if (isFromOtherDevice || data.sourceStationName?.startsWith('IA Claude')) {
            setRealtimeNotice(
              `Atendimento ${incoming.attendanceNumber} sincronizado de ${
                data.sourceStationName || 'outro aparelho'
              }`
            );
            setTimeout(() => setRealtimeNotice(null), 4500);
          }
        } else if (data.type === 'attendance:deleted' && data.attendanceId) {
          const deletedId = data.attendanceId;
          setAttendances((prev) => prev.filter((a) => a.id !== deletedId));
        } else if (data.type === 'attendance:cleared') {
          setAttendances([]);
          setActiveAttendanceId(null);
          if (isFromOtherDevice) {
            setRealtimeNotice(
              `Todos os atendimentos foram excluídos por ${
                data.sourceStationName || 'outro aparelho'
              }`
            );
            setTimeout(() => setRealtimeNotice(null), 5000);
          }
        } else if (data.type === 'attendance:focus' && data.attendance) {
          const focused = data.attendance;
          setAttendances((prev) => {
            const exists = prev.some((a) => a.id === focused.id);
            const nextList = exists
              ? prev.map((a) => (a.id === focused.id ? focused : a))
              : [focused, ...prev];
            return nextList.map((a) =>
              a.id === focused.id && data.step
                ? { ...a, currentStep: data.step }
                : a
            );
          });
          const recentLocal = recentLocalNavigationRef.current;
          const justNavigatedLocallyElsewhere =
            isFromOtherDevice &&
            recentLocal != null &&
            recentLocal.id !== focused.id &&
            Date.now() - recentLocal.at < 8000;
          if (!justNavigatedLocallyElsewhere) {
            setActiveAttendanceId(focused.id);
            setActiveTab('painel');
            if (isFromOtherDevice) {
              setRealtimeNotice(
                `Tela sincronizada com ${
                  data.sourceStationName || 'outro aparelho'
                }: Atendimento ${focused.attendanceNumber} (Etapa ${data.step || focused.currentStep})`
              );
              setTimeout(() => setRealtimeNotice(null), 6000);
            }
          }
        } else if (data.type === 'materials:updated' && Array.isArray(data.materials)) {
          setMaterials(data.materials);
        } else if (data.type === 'settings:updated' && data.settings) {
          setSettings(data.settings);
        } else if (data.type === 'julia:updated' && data.juliaData) {
          setJuliaData(data.juliaData);
          if (isFromOtherDevice) {
            setRealtimeNotice(
              `Departamento Júlia Marketing sincronizado de ${
                data.sourceStationName || 'outro aparelho'
              }`
            );
            setTimeout(() => setRealtimeNotice(null), 4500);
          }
        }
      } catch {
        // ignore malformed event
      }
    };

    return () => {
      es.close();
    };
  }, [deviceId, deviceFormFactor, stationName, isInstalled]);

  // Periodic Heartbeat to keep active attendance & step synced across the 3 devices
  useEffect(() => {
    const sendHeartbeat = async () => {
      try {
        const res = await fetch('/api/devices/heartbeat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            deviceId,
            formFactor: deviceFormFactor,
            stationName,
            activeAttendanceId: activeAttendance?.id || null,
            activeAttendanceNumber: activeAttendance?.attendanceNumber || null,
            activeStep: activeAttendance?.currentStep || 1,
            isStandalonePwa: isInstalled,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.devices)) {
            setConnectedDevices(data.devices);
          }
        }
      } catch {
        // ignore offline heartbeat error
      }
    };

    sendHeartbeat();
    const timer = setInterval(sendHeartbeat, 20000);
    return () => clearInterval(timer);
  }, [
    deviceId,
    deviceFormFactor,
    stationName,
    activeAttendance?.id,
    activeAttendance?.attendanceNumber,
    activeAttendance?.currentStep,
    isInstalled,
  ]);

  const handleBroadcastFocusAttendance = async () => {
    if (!activeAttendance) return;
    await handlePersistAttendance(activeAttendance);
    await fetch('/api/devices/focus-attendance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        attendanceId: activeAttendance.id,
        step: activeAttendance.currentStep,
        sourceDeviceId: deviceId,
        sourceStationName: stationName,
        sourceFormFactor: deviceFormFactor,
      }),
    });
  };

  const handleCreateNewAttendance = async (orderType: any = 'Reforma') => {
    const validOrderType = (orderType === 'Fabricação' || orderType === 'Reforma') ? orderType : 'Reforma';
    setIsSaving(true);
    setSaveError(null);
    try {
      const tempId = `att-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
      const res = await fetch('/api/attendances', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-device-id': deviceId,
          'x-station-name': stationName,
        },
        body: JSON.stringify({
          id: tempId,
          ownerId: currentUser?.uid || 'system',
          status: 'Rascunho',
          currentStep: 1,
          reviewerName: settings.responsibleDefaultName || '',
          orderType: validOrderType,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.attendance) {
        throw new Error(data.error || 'Erro ao criar novo atendimento.');
      }
      const created: AttendanceRecord = data.attendance;
      if (currentUser && currentUser.emailVerified) {
        await syncAttendanceToFirestore(created, false);
      }
      setAttendances((prev) => [created, ...prev]);
      focusAttendanceLocally(created.id);
      setActiveTab('atendimentos');
      setLastSavedSuccessAt(new Date().toLocaleTimeString('pt-BR'));
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Erro ao criar novo atendimento.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  // Cadastro de atendimento na mesa da Carla: cria o pedido (reaproveitando ou cadastrando
  // o cliente no servidor) e, em seguida, envia as fotos selecionadas já direto pro
  // atendimento recém-criado — tudo num só fluxo, sem precisar abrir a mesa de destino
  // (Pedro/Lucas) depois para repetir o cadastro ou anexar as fotos.
  const handleCreateOrderFromCarla = async (
    payload: Record<string, unknown>,
    photoFiles: File[],
    additionalProductPhotos?: Record<string, File[]>
  ): Promise<{ ok: true; order: AttendanceRecord } | { ok: false; error: string }> => {
    try {
      const res = await fetch('/api/orders/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.order) {
        return { ok: false, error: data.error || 'Erro ao registrar atendimento.' };
      }
      const created: AttendanceRecord = data.order;
      attendancesRef.current = [created, ...attendancesRef.current];
      setAttendances((prev) => (prev.some((a) => a.id === created.id) ? prev : [created, ...prev]));
      if (data.client) {
        setClients((prev) => {
          const idx = prev.findIndex((c) => c.id === data.client.id);
          if (idx === -1) return [data.client, ...prev];
          const copy = [...prev];
          copy[idx] = data.client;
          return copy;
        });
      }
      for (const file of photoFiles) {
        await handleUploadPhotoFile(
          file,
          'Frente',
          `Foto do atendimento ${created.attendanceNumber}`,
          created.furnitureType,
          undefined,
          created.id
        );
      }
      if (additionalProductPhotos) {
        for (const product of created.additionalProducts || []) {
          const files = additionalProductPhotos[product.id];
          if (!files) continue;
          for (const file of files) {
            await handleUploadPhotoFile(
              file,
              'Frente',
              `Foto de ${product.description} (${created.attendanceNumber})`,
              product.description,
              undefined,
              created.id,
              product.id
            );
          }
        }
      }
      return { ok: true, order: created };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Erro de comunicação ao registrar atendimento.',
      };
    }
  };

  const handleUpdateDraftLocal = (
    updated: AttendanceRecord,
    markStaleReason?: string
  ) => {
    const now = new Date().toISOString();
    const recordWithLog: AttendanceRecord = markStaleReason
      ? {
          ...updated,
          updatedAt: now,
          auditHistory: [
            {
              id: `log-${Date.now()}`,
              timestamp: now,
              actor: updated.reviewerName || currentUser?.email || 'Operador',
              stage: 'Revisão / Controle de Versão',
              action: 'Etapas marcadas como "Precisa revisar"',
              details: markStaleReason,
            },
            ...updated.auditHistory,
          ],
        }
      : { ...updated, updatedAt: now };

    setAttendances((prev) =>
      prev.map((a) => (a.id === recordWithLog.id ? recordWithLog : a))
    );
  };

  const handlePersistAttendance = async (
    recordToSave: AttendanceRecord,
    logAction?: string,
    logStage?: string
  ): Promise<boolean> => {
    setIsSaving(true);
    setSaveError(null);
    try {
      const now = new Date().toISOString();
      const payload: AttendanceRecord = logAction
        ? {
            ...recordToSave,
            updatedAt: now,
            auditHistory: [
              {
                id: `log-${Date.now()}`,
                timestamp: now,
                actor:
                  recordToSave.reviewerName ||
                  currentUser?.displayName ||
                  currentUser?.email ||
                  'Responsável Castros Interiores',
                stage: logStage || 'Atendimento',
                action: logAction,
                details: `Gravado com sucesso no banco de dados (${recordToSave.attendanceNumber}).`,
              },
              ...recordToSave.auditHistory,
            ],
          }
        : { ...recordToSave, updatedAt: now };

      const res = await fetch(`/api/attendances/${payload.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-device-id': deviceId,
          'x-station-name': stationName,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.attendance) {
        throw new Error(data.error || 'Falha ao gravar atendimento no servidor.');
      }

      if (currentUser && currentUser.emailVerified) {
        await syncAttendanceToFirestore(data.attendance, true);
      }

      setAttendances((prev) =>
        prev.map((a) => (a.id === data.attendance.id ? data.attendance : a))
      );
      setLastSavedSuccessAt(new Date().toLocaleTimeString('pt-BR'));
      return true;
    } catch (err) {
      setSaveError(
        err instanceof Error
          ? err.message
          : 'Erro ao confirmar gravação do atendimento.'
      );
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const handleUploadPhotoFile = async (
    fileOrDataUrl: File | string,
    category: PhotoCategory,
    caption: string,
    furnitureLabel: string,
    existingFailedPhotoId?: string,
    // Normalmente envia pro atendimento ativo (activeAttendance); um id explícito permite
    // enviar fotos logo após criar um atendimento novo (ex.: cadastro na mesa da Carla),
    // antes dele virar o atendimento ativo na tela.
    targetAttendanceId?: string,
    // Produto adicional (além do principal) ao qual esta foto pertence, quando o pedido
    // tiver mais de um produto (additionalProducts). Ausente = foto do produto principal.
    productId?: string
  ) => {
    const attendanceId = targetAttendanceId || activeAttendance?.id;
    if (!attendanceId) return;

    // Sempre lê o atendimento mais atual da ref (não o `activeAttendance` fechado
    // nesta função) — essencial quando várias fotos são enviadas em sequência:
    // sem isso, cada chamada ignoraria as fotos já salvas pelas chamadas
    // anteriores do mesmo lote e as sobrescreveria ao gravar no servidor.
    const readCurrentAttendance = (): AttendanceRecord | undefined =>
      attendancesRef.current.find((a) => a.id === attendanceId) ||
      (targetAttendanceId ? undefined : activeAttendance || undefined);

    const baseAttendance = readCurrentAttendance();
    if (!baseAttendance) return;
    const photoId = existingFailedPhotoId || `photo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const nextPhotoNumber = baseAttendance.photos.length + 1;
    const code = `F-${String(nextPhotoNumber).padStart(2, '0')}`;

    const { fullDataUrl, thumbnailDataUrl, mimeType } =
      await createCompressedThumbnail(fileOrDataUrl);

    const optimisticPhoto: AttendancePhoto = {
      id: photoId,
      code,
      attendanceId,
      productId,
      furnitureLabel,
      category,
      caption,
      imageUrl: '',
      thumbnailDataUrl,
      mimeType,
      uploadStatus: 'uploading',
      createdAt: new Date().toISOString(),
    };

    // Reler aqui (depois do await de compressão da miniatura) para incluir
    // qualquer foto que outra chamada já tenha salvo nesse meio-tempo.
    const preUploadAttendance = readCurrentAttendance() || baseAttendance;
    const updatedPhotosUploading = existingFailedPhotoId
      ? preUploadAttendance.photos.map((p) =>
          p.id === existingFailedPhotoId
            ? { ...p, uploadStatus: 'uploading' as const, errorMessage: undefined }
            : p
        )
      : [...preUploadAttendance.photos, optimisticPhoto];

    const hasExistingAnalysis =
      preUploadAttendance.defectFindings.length > 0 || preUploadAttendance.reviewCompleted;

    const draftUploading: AttendanceRecord = {
      ...preUploadAttendance,
      photos: updatedPhotosUploading,
      status:
        preUploadAttendance.status === 'Rascunho' ||
        preUploadAttendance.status === 'Aguardando fotos'
          ? 'Pronto para análise'
          : preUploadAttendance.status,
      reviewCompleted: hasExistingAnalysis ? false : preUploadAttendance.reviewCompleted,
      staleness: hasExistingAnalysis
        ? {
            defectsAnalysisNeedsReview: true,
            responsibleReviewNeedsUpdate: true,
            reuseNeedsReview: true,
            proposalNeedsReview: true,
            opinionNeedsReview: true,
            staleReason:
              'Novas fotos foram adicionadas ao atendimento. Reexecute ou revise a análise técnica.',
          }
        : preUploadAttendance.staleness,
    };

    setAttendances((prev) =>
      prev.map((a) => (a.id === draftUploading.id ? draftUploading : a))
    );

    try {
      const uploadRes = await fetch('/api/photos/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          attendanceId,
          photoId,
          dataUrl: fullDataUrl,
          mimeType,
        }),
      });
      const uploadData = await uploadRes.json();
      if (!uploadRes.ok || !uploadData.imageUrl) {
        throw new Error(uploadData.error || 'Falha no envio da imagem.');
      }

      // Lê de novo após o upload: outras fotos do mesmo lote podem ter
      // terminado de salvar enquanto esta estava sendo enviada ao servidor.
      const postUploadAttendance = readCurrentAttendance() || draftUploading;
      const photosForFinalSave = postUploadAttendance.photos.some((p) => p.id === photoId)
        ? postUploadAttendance.photos
        : draftUploading.photos;
      const finalPhotos = photosForFinalSave.map((p) =>
        p.id === photoId
          ? {
              ...p,
              imageUrl: uploadData.imageUrl,
              uploadStatus: 'saved' as const,
            }
          : p
      );

      const finalRecord: AttendanceRecord = {
        ...postUploadAttendance,
        photos: finalPhotos,
      };

      await handlePersistAttendance(
        finalRecord,
        `Foto ${code} (${category}) salva no armazenamento privado`,
        'Fotos'
      );
    } catch (err) {
      const errorAttendance = readCurrentAttendance() || draftUploading;
      const photosForErrorSave = errorAttendance.photos.some((p) => p.id === photoId)
        ? errorAttendance.photos
        : draftUploading.photos;
      const failedPhotos = photosForErrorSave.map((p) =>
        p.id === photoId
          ? {
              ...p,
              uploadStatus: 'error' as const,
              errorMessage:
                err instanceof Error ? err.message : 'Erro ao enviar foto',
            }
          : p
      );
      setAttendances((prev) =>
        prev.map((a) =>
          a.id === errorAttendance.id ? { ...errorAttendance, photos: failedPhotos } : a
        )
      );
    }
  };

  const handleRunDefectsAnalysis = async () => {
    if (!activeAttendance || isAnalyzingDefects) return;
    setIsAnalyzingDefects(true);
    setAiError(null);

    try {
      // Save current state before calling server AI
      await handlePersistAttendance(activeAttendance);

      const res = await fetch('/api/ai/analyze-defects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ attendanceId: activeAttendance.id }),
      });
      const data = await res.json();
      if (!res.ok || !data.attendance) {
        throw new Error(
          data.error || 'Não foi possível concluir a análise de defeitos com o Claude.'
        );
      }
      if (currentUser && currentUser.emailVerified) {
        await syncAttendanceToFirestore(data.attendance, true);
      }
      setAttendances((prev) =>
        prev.map((a) => (a.id === data.attendance.id ? data.attendance : a))
      );
      setLastSavedSuccessAt(new Date().toLocaleTimeString('pt-BR'));
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'Erro ao executar a análise de imagens com Claude.'
      );
    } finally {
      setIsAnalyzingDefects(false);
    }
  };

  const handleRunReuseAnalysis = async () => {
    if (!activeAttendance || isAnalyzingReuse) return;
    setIsAnalyzingReuse(true);
    setAiError(null);

    try {
      await handlePersistAttendance(activeAttendance);

      const res = await fetch('/api/ai/analyze-reuse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ attendanceId: activeAttendance.id }),
      });
      const data = await res.json();
      if (!res.ok || !data.attendance) {
        throw new Error(
          data.error || 'Não foi possível concluir a avaliação de reaproveitamento.'
        );
      }
      if (currentUser && currentUser.emailVerified) {
        await syncAttendanceToFirestore(data.attendance, true);
      }
      setAttendances((prev) =>
        prev.map((a) => (a.id === data.attendance.id ? data.attendance : a))
      );
      setLastSavedSuccessAt(new Date().toLocaleTimeString('pt-BR'));
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'Erro ao executar a segunda avaliação de reaproveitamento.'
      );
    } finally {
      setIsAnalyzingReuse(false);
    }
  };

  const handlePrepareMaterialsList = async () => {
    if (!activeAttendance || isPreparingMaterialsList) return;
    setIsPreparingMaterialsList(true);
    setAiError(null);

    try {
      await handlePersistAttendance(activeAttendance);

      const res = await fetch(
        `/api/attendances/${activeAttendance.id}/materials-list/prepare`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            actorName: currentUser?.displayName || currentUser?.email || undefined,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok || !data.attendance) {
        throw new Error(
          data.error || 'Não foi possível preparar a lista de materiais da reforma.'
        );
      }
      if (currentUser && currentUser.emailVerified) {
        await syncAttendanceToFirestore(data.attendance, true);
      }
      setAttendances((prev) =>
        prev.map((a) => (a.id === data.attendance.id ? data.attendance : a))
      );
      setLastSavedSuccessAt(new Date().toLocaleTimeString('pt-BR'));
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'Erro ao preparar a lista de materiais da reforma.'
      );
    } finally {
      setIsPreparingMaterialsList(false);
    }
  };

  const handleApproveProposal = async (
    tier: ProposalTier,
    componentDecisions: Array<{ key: ReformComponentDecisionKey; decision: string }>
  ) => {
    if (!activeAttendance) return;
    setAiError(null);
    try {
      const res = await fetch(
        `/api/attendances/${activeAttendance.id}/proposals/${tier}/approve`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            componentDecisions,
            actorName: currentUser?.displayName || currentUser?.email || undefined,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok || !data.attendance) {
        throw new Error(data.error || 'Não foi possível aprovar a proposta.');
      }
      if (currentUser && currentUser.emailVerified) {
        await syncAttendanceToFirestore(data.attendance, true);
      }
      setAttendances((prev) =>
        prev.map((a) => (a.id === data.attendance.id ? data.attendance : a))
      );
      setLastSavedSuccessAt(new Date().toLocaleTimeString('pt-BR'));
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Erro ao aprovar a proposta.');
    }
  };

  const handleSendPurchaseRequest = async (sourcingNotes: string) => {
    if (!activeAttendance || isSendingPurchaseRequest) return;
    setIsSendingPurchaseRequest(true);
    setAiError(null);
    try {
      const res = await fetch(
        `/api/attendances/${activeAttendance.id}/purchase-requests`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sourcingNotes,
            actorName: currentUser?.displayName || currentUser?.email || undefined,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok || !data.attendance) {
        throw new Error(data.error || 'Não foi possível enviar o pedido de compra.');
      }
      if (currentUser && currentUser.emailVerified) {
        await syncAttendanceToFirestore(data.attendance, true);
      }
      setAttendances((prev) =>
        prev.map((a) => (a.id === data.attendance.id ? data.attendance : a))
      );
      setLastSavedSuccessAt(new Date().toLocaleTimeString('pt-BR'));
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Erro ao enviar o pedido de compra.');
    } finally {
      setIsSendingPurchaseRequest(false);
    }
  };

  const handleDeleteAttendance = async (id: string) => {
    try {
      await fetch(`/api/attendances/${id}`, {
        method: 'DELETE',
        headers: {
          'x-device-id': deviceId,
          'x-station-name': stationName,
        },
      });
      if (currentUser && currentUser.emailVerified) {
        await deleteAttendanceFromFirestore(id);
      }
      const remaining = attendances.filter((a) => a.id !== id);
      setAttendances(remaining);
      if (activeAttendanceId === id) {
        setActiveAttendanceId(remaining[0]?.id || null);
      }
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Erro ao remover atendimento.'
      );
    }
  };

  const handleDeleteAllAttendances = async () => {
    setIsSaving(true);
    setSaveError(null);
    try {
      await fetch('/api/attendances', {
        method: 'DELETE',
        headers: {
          'x-device-id': deviceId,
          'x-station-name': stationName,
        },
      });
      if (currentUser && currentUser.emailVerified) {
        await deleteAllAttendancesFromFirestore();
      }
      setAttendances([]);
      setActiveAttendanceId(null);
      setConfirmClearAll(false);
      setRealtimeNotice('Todos os atendimentos foram excluídos com sucesso.');
      setTimeout(() => setRealtimeNotice(null), 4500);
    } catch (err) {
      setSaveError(
        err instanceof Error
          ? err.message
          : 'Erro ao excluir todos os atendimentos.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveMaterialCatalogItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMatName.trim()) return;
    const costFloat = parseFloat(newMatCostReais.replace(',', '.'));
    const unitCostCents =
      !Number.isNaN(costFloat) && costFloat >= 0 ? Math.round(costFloat * 100) : 0;

    try {
      if (editingMaterialId) {
        const res = await fetch(`/api/materials/${editingMaterialId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: newMatName.trim(),
            category: newMatCategory,
            unit: newMatUnit.trim() || 'un',
            unitCostCents,
            supplier: newMatSupplier.trim() || 'não informado',
          }),
        });
        const data = await res.json();
        if (res.ok && data.material) {
          if (currentUser && currentUser.emailVerified) {
            await syncMaterialToFirestore(data.material, true);
          }
          setMaterials((prev) =>
            prev.map((m) => (m.id === editingMaterialId ? data.material : m))
          );
        }
        setEditingMaterialId(null);
      } else {
        const res = await fetch('/api/materials', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ownerId: currentUser?.uid || 'system',
            name: newMatName.trim(),
            category: newMatCategory,
            unit: newMatUnit.trim() || 'un',
            unitCostCents,
            supplier: newMatSupplier.trim() || 'não informado',
          }),
        });
        const data = await res.json();
        if (res.ok && data.material) {
          if (currentUser && currentUser.emailVerified) {
            await syncMaterialToFirestore(data.material, false);
          }
          setMaterials((prev) => [data.material, ...prev]);
        }
      }
      setNewMatName('');
      setNewMatCostReais('');
      setNewMatSupplier('');
    } catch (err) {
      console.error('Erro ao salvar material:', err);
    }
  };

  const handleDeleteMaterial = async (id: string) => {
    await fetch(`/api/materials/${id}`, { method: 'DELETE' });
    setMaterials((prev) => prev.filter((m) => m.id !== id));
  };

  const handleSaveRichMaterial = async (item: MaterialCatalogItem) => {
    try {
      const isEditing = materials.some((m) => m.id === item.id);
      const url = isEditing ? `/api/materials/${item.id}` : '/api/materials';
      const method = isEditing ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item),
      });
      const data = await res.json();
      if (res.ok && data.material) {
        if (currentUser && currentUser.emailVerified) {
          await syncMaterialToFirestore(data.material, isEditing);
        }
        setMaterials((prev) => {
          const idx = prev.findIndex((m) => m.id === data.material.id);
          if (idx >= 0) {
            const updated = [...prev];
            updated[idx] = data.material;
            return updated;
          }
          return [data.material, ...prev];
        });
      }
    } catch (err) {
      console.error('Erro ao salvar material:', err);
    }
  };

  // Mescla itens duplicados do catálogo (ex.: "Queima Linho" cadastrado 2x) — nunca
  // escolhe sozinho qual manter, só executa a decisão que o usuário já confirmou na
  // tela. O servidor soma o estoque e remapeia toda referência existente (listas de
  // materiais, fichas técnicas, orçamentos) do(s) id(s) removido(s) pro id mantido.
  const handleMergeDuplicateMaterials = async (keepId: string, removeIds: string[]) => {
    const res = await fetch('/api/materials/merge-duplicates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ keepId, removeIds }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      throw new Error(data.error || 'Erro ao mesclar materiais duplicados.');
    }
    setMaterials(data.materials);
    setAttendances(data.attendances);
  };

  const handleRecalculateBudgetsFromCatalog = async () => {
    try {
      const res = await fetch('/api/orders/recalculate-budgets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (res.ok && data.attendances) {
        setAttendances(data.attendances);
        setRealtimeNotice(
          `Orçamentos recalculados com sucesso! ${data.recalculatedOrdersCount || 0} pedido(s) sincronizados com os preços vigentes.`
        );
        setTimeout(() => setRealtimeNotice(null), 5000);
      }
    } catch (err) {
      console.error('Erro ao recalcular orçamentos:', err);
    }
  };

  const handleUploadAgentPortrait = async (deskId: DepartmentId, dataUrl: string) => {
    setIsUploadingPortrait(true);
    try {
      const res = await fetch(`/api/agent-portraits/${deskId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataUrl, mimeType: 'image/jpeg' }),
      });
      const data = await res.json();
      if (!res.ok || !data.settings) {
        throw new Error(data.error || 'Não foi possível salvar o retrato do agente.');
      }
      setSettings(data.settings);
      setPortraitUploadTarget(null);
      setLastSavedSuccessAt(new Date().toLocaleTimeString('pt-BR'));
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Erro ao salvar o retrato do agente.'
      );
    } finally {
      setIsUploadingPortrait(false);
    }
  };

  const handleUploadOfficeCover = async (dataUrl: string) => {
    setIsUploadingPortrait(true);
    try {
      const res = await fetch('/api/office-cover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataUrl, mimeType: 'image/jpeg' }),
      });
      const data = await res.json();
      if (!res.ok || !data.settings) {
        throw new Error(data.error || 'Não foi possível salvar a imagem de capa.');
      }
      setSettings(data.settings);
      setPortraitUploadTarget(null);
      setLastSavedSuccessAt(new Date().toLocaleTimeString('pt-BR'));
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Erro ao salvar a imagem de capa.'
      );
    } finally {
      setIsUploadingPortrait(false);
    }
  };

  const handlePersistSettings = async (nextSettings: WorkshopSettings) => {
    setIsSaving(true);
    try {
      setSettings(nextSettings);
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextSettings),
      });
      if (res.ok) {
        setLastSavedSuccessAt(new Date().toLocaleTimeString('pt-BR'));
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await handlePersistSettings(settings);
  };

  const handleActivateStationMode = (
    newFactor: DeviceFormFactor,
    newStation: string,
    targetStep: number
  ) => {
    handleUpdateDeviceIdentity(newFactor, newStation);
    if (activeAttendance) {
      handleUpdateDraftLocal({ ...activeAttendance, currentStep: targetStep });
    }
    setActiveTab('painel');
    setRealtimeNotice(
      `Modo ativado: ${newStation} — direcionado para a Etapa ${targetStep}`
    );
    setTimeout(() => setRealtimeNotice(null), 4000);
  };

  const filteredAttendances = attendances.filter((a) => {
    const matchesStatus = statusFilter === 'TODOS' || a.status === statusFilter;

    const stage = deriveAttendanceStage(a);
    const matchesStageTab =
      attendanceStageTab === 'todos'
        ? true
        : attendanceStageTab === 'encerrados'
        ? stage === 'encerrado'
        : attendanceStageTab === 'aguardando_retorno'
        ? stage === 'aguardando_cliente'
        : stage !== 'encerrado' && stage !== 'aguardando_cliente'; // 'ativos'

    const q = attendanceSearch.toLowerCase().trim();
    if (!q) return matchesStatus && matchesStageTab;
    return (
      matchesStatus &&
      matchesStageTab &&
      (a.attendanceNumber?.toLowerCase().includes(q) ||
        a.clientName?.toLowerCase().includes(q) ||
        a.furnitureType?.toLowerCase().includes(q) ||
        a.clientPhone?.toLowerCase().includes(q))
    );
  });

  const attendanceStageCounts = React.useMemo(() => {
    const counts = { ativos: 0, aguardando_retorno: 0, encerrados: 0 };
    for (const a of attendances) {
      const stage = deriveAttendanceStage(a);
      if (stage === 'encerrado') counts.encerrados += 1;
      else if (stage === 'aguardando_cliente') counts.aguardando_retorno += 1;
      else counts.ativos += 1;
    }
    return counts;
  }, [attendances]);

  // Base de clientes: fonte principal é o cadastro geral (clients, vindo do servidor),
  // ligado aos atendimentos por clientId — assim o endereço completo cadastrado aparece
  // aqui também, não só na mesa da Carla. Atendimentos sem clientId (dado antigo que por
  // algum motivo não foi vinculado) ainda aparecem, agrupados por nome+telefone, pra não
  // sumir nenhum registro existente da lista.
  const clientsSummary = React.useMemo(() => {
    type ClientSummaryRow = {
      id: string;
      name: string;
      phone: string;
      address?: ClientRecord['address'];
      attendancesCount: number;
      lastUpdate: string;
      attendances: AttendanceRecord[];
    };
    const byClientId = new Map<string, ClientSummaryRow>();
    clients.forEach((c) => {
      byClientId.set(c.id, {
        id: c.id,
        name: formatMissingText(c.name),
        phone: formatMissingText(c.phone),
        address: c.address,
        attendancesCount: 0,
        lastUpdate: c.updatedAt,
        attendances: [],
      });
    });

    const orphansByKey = new Map<string, ClientSummaryRow>();
    attendances.forEach((a) => {
      const row = a.clientId ? byClientId.get(a.clientId) : undefined;
      if (row) {
        row.attendancesCount += 1;
        row.attendances.push(a);
        if (new Date(a.updatedAt) > new Date(row.lastUpdate)) {
          row.lastUpdate = a.updatedAt;
        }
        return;
      }
      const key = `${(a.clientName || '').trim().toLowerCase()}|${(a.clientPhone || '').trim()}`;
      const existing = orphansByKey.get(key);
      if (existing) {
        existing.attendancesCount += 1;
        existing.attendances.push(a);
        if (new Date(a.updatedAt) > new Date(existing.lastUpdate)) {
          existing.lastUpdate = a.updatedAt;
        }
      } else {
        orphansByKey.set(key, {
          id: `orphan-${key}`,
          name: formatMissingText(a.clientName),
          phone: formatMissingText(a.clientPhone),
          attendancesCount: 1,
          lastUpdate: a.updatedAt,
          attendances: [a],
        });
      }
    });

    const all = [...byClientId.values(), ...orphansByKey.values()].filter((c) => c.attendancesCount > 0);
    return all.filter((c) =>
      !clientSearch.trim()
        ? true
        : c.name.toLowerCase().includes(clientSearch.toLowerCase()) ||
          c.phone.toLowerCase().includes(clientSearch.toLowerCase())
    );
  }, [attendances, clients, clientSearch]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F9F6F0] text-[#1C1917]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-8 px-6 py-4 bg-[#FAF8F5] border-b border-[#E5DEC9]">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#painel"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('painel');
          }}
          className="shrink-0"
        >
          <CastrosLogo variant="header" size={38} />
        </a>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#57534E]">
          <button
            type="button"
            onClick={() => setActiveTab('painel')}
            className={`hover:text-[#181512] transition-colors whitespace-nowrap shrink-0 py-1 ${
              activeTab === 'painel'
                ? 'text-[#181512] font-semibold underline underline-offset-8 decoration-2 decoration-[#9A7138]'
                : ''
            }`}
          >
            Painel
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('escritorio')}
            className={`hover:text-[#181512] transition-colors whitespace-nowrap shrink-0 py-1 flex items-center gap-1.5 ${
              activeTab === 'escritorio'
                ? 'text-[#181512] font-semibold underline underline-offset-8 decoration-2 decoration-[#9A7138]'
                : ''
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-[#9A7138]" />
            Escritório de Mesas
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('atendimentos')}
            className={`hover:text-[#181512] transition-colors whitespace-nowrap shrink-0 py-1 ${
              activeTab === 'atendimentos'
                ? 'text-[#181512] font-semibold underline underline-offset-8 decoration-2 decoration-[#9A7138]'
                : ''
            }`}
          >
            Atendimentos ({attendances.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('agentes')}
            className={`hover:text-[#181512] transition-colors whitespace-nowrap shrink-0 py-1 ${
              activeTab === 'agentes'
                ? 'text-[#181512] font-semibold underline underline-offset-8 decoration-2 decoration-[#9A7138]'
                : ''
            }`}
          >
            Agentes IA & Postos
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('clientes')}
            className={`hover:text-[#181512] transition-colors whitespace-nowrap shrink-0 py-1 ${
              activeTab === 'clientes'
                ? 'text-[#181512] font-semibold underline underline-offset-8 decoration-2 decoration-[#9A7138]'
                : ''
            }`}
          >
            Clientes
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('materiais')}
            className={`hover:text-[#181512] transition-colors whitespace-nowrap shrink-0 py-1 ${
              activeTab === 'materiais'
                ? 'text-[#181512] font-semibold underline underline-offset-8 decoration-2 decoration-[#9A7138]'
                : ''
            }`}
          >
            Materiais e serviços
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('relatorios')}
            className={`hover:text-[#181512] transition-colors whitespace-nowrap shrink-0 py-1 ${
              activeTab === 'relatorios'
                ? 'text-[#181512] font-semibold underline underline-offset-8 decoration-2 decoration-[#9A7138]'
                : ''
            }`}
          >
            Relatórios
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('manual')}
            className={`hover:text-[#181512] transition-colors whitespace-nowrap shrink-0 py-1 ${
              activeTab === 'manual'
                ? 'text-[#181512] font-semibold underline underline-offset-8 decoration-2 decoration-[#9A7138]'
                : ''
            }`}
          >
            Manual e Ajuda
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('configuracoes')}
            className={`hover:text-[#181512] transition-colors whitespace-nowrap shrink-0 py-1 ${
              activeTab === 'configuracoes'
                ? 'text-[#181512] font-semibold underline underline-offset-8 decoration-2 decoration-[#9A7138]'
                : ''
            }`}
          >
            Configurações
          </button>
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleCreateNewAttendance('Reforma')}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#9A7138] hover:bg-[#845E2B] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Novo atendimento
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden p-2 rounded-lg border border-[#D6CFC5] text-[#181512]"
            aria-label="Abrir menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-[#181512] text-[#F9F6F0] px-6 py-4 border-b border-[#2E2722] flex flex-wrap gap-2">
          {(
            [
              ['painel', 'Painel'],
              ['escritorio', 'Escritório de Mesas'],
              ['atendimentos', `Atendimentos (${attendances.length})`],
              ['agentes', 'Agentes IA & Postos'],
              ['clientes', 'Clientes'],
              ['materiais', 'Materiais e serviços'],
              ['relatorios', 'Relatórios'],
              ['manual', 'Manual e Ajuda'],
              ['configuracoes', 'Configurações'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setActiveTab(key);
                setMobileMenuOpen(false);
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap ${
                activeTab === key
                  ? 'bg-[#9A7138] text-white'
                  : 'bg-[#26211C] text-[#D6CFC5]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {/* Main Content Container */}
      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 py-6 pb-24 lg:pb-8 space-y-6">
        {/* Real-Time Multi-Device Sync Notification Banner */}
        {realtimeNotice && (
          <div className="rounded-xl bg-[#181512] text-[#F9F6F0] px-4 py-3 flex items-center justify-between gap-3 text-xs shadow-md border border-[#9A7138]">
            <div className="flex items-center gap-2">
              <Wifi className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="font-medium">{realtimeNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setRealtimeNotice(null)}
              className="text-[#D6CFC5] hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Corporate Multi-Device (Computador · Tablet · Celular) & Cloud Access Bar */}
        <div className="rounded-xl bg-white border border-[#E5DEC9] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2.5 text-[#57534E]">
            <button
              type="button"
              onClick={() => setSyncModalOpen(true)}
              className="flex items-center gap-2 font-semibold text-[#181512] hover:text-[#9A7138] transition-colors text-left"
            >
              {deviceFormFactor === 'Celular' ? (
                <Smartphone className="w-4 h-4 text-[#9A7138] shrink-0" />
              ) : deviceFormFactor === 'Tablet' ? (
                <Tablet className="w-4 h-4 text-[#9A7138] shrink-0" />
              ) : (
                <Monitor className="w-4 h-4 text-[#9A7138] shrink-0" />
              )}
              <span>{stationName}</span>
            </button>
            <span aria-hidden="true">·</span>
            <span className="flex items-center gap-1.5 text-emerald-800 font-medium">
              <span
                className={`w-2 h-2 rounded-full ${
                  isOnline && sseConnected ? 'bg-emerald-600' : 'bg-amber-500'
                }`}
              />
              {connectedDevices.length} aparelho(s) conectado(s) em tempo real
            </span>
            <span aria-hidden="true" className="hidden sm:inline">
              ·
            </span>
            {authReady && currentUser ? (
              <span className="hidden sm:inline font-medium text-[#181512]">
                Cloud: {currentUser.displayName || currentUser.email}
              </span>
            ) : (
              <span className="hidden sm:inline text-[#6B6257]">
                Sincronizado via Servidor Corporativo
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* In-App PWA Install Button */}
            <PWAInstallButton
              compact
              onOpenGuideModal={() => setSyncModalOpen(true)}
            />

            {/* Transmit current attendance to other connected devices */}
            {activeAttendance && (
              <button
                type="button"
                onClick={handleBroadcastFocusAttendance}
                className="px-3 py-1.5 rounded-lg border border-[#D8C5A3] bg-[#FAF6EE] hover:bg-[#F3EFE6] text-[#181512] font-medium flex items-center gap-1.5 whitespace-nowrap"
                title="Abrir este atendimento imediatamente no Celular, Tablet e Computador"
              >
                <Send className="w-3.5 h-3.5 text-[#9A7138]" />
                <span className="hidden sm:inline">Abrir nos 3 Aparelhos</span>
                <span className="sm:hidden">Sincronizar Tela</span>
              </button>
            )}

            {/* Open QR Code & Multi-Device Hub */}
            <button
              type="button"
              onClick={() => setSyncModalOpen(true)}
              className="px-3 py-1.5 rounded-lg bg-[#181512] hover:bg-[#2E2722] text-white font-medium flex items-center gap-1.5 whitespace-nowrap"
            >
              <QrCode className="w-3.5 h-3.5 text-[#9A7138]" />
              <span>Celular · Tablet · PC ({connectedDevices.length})</span>
            </button>

            {authError && <span className="text-red-700">{authError}</span>}
            {currentUser ? (
              <button
                type="button"
                onClick={() => signOutUser()}
                className="px-2.5 py-1.5 rounded-lg border border-[#D6CFC5] hover:bg-[#F3EFE6] text-[#181512] font-medium flex items-center gap-1 whitespace-nowrap"
                title="Sair da conta Google"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Sair</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={async () => {
                  setAuthError(null);
                  try {
                    await signInWithGoogle();
                  } catch (err) {
                    setAuthError(
                      err instanceof Error
                        ? 'Use o botão QR Code para sincronizar direto sem popup.'
                        : 'Erro na autenticação.'
                    );
                  }
                }}
                className="px-3 py-1.5 rounded-lg border border-[#D6CFC5] bg-white hover:bg-[#F3EFE6] text-[#181512] font-medium whitespace-nowrap flex items-center gap-1.5"
              >
                <UserCheck className="w-3.5 h-3.5 text-[#9A7138]" />
                <span className="hidden sm:inline">Conta Google</span>
              </button>
            )}
          </div>
        </div>

        {isLoadingStore ? (
          <div className="p-12 rounded-xl bg-white border border-[#E5DEC9] text-center text-sm text-[#6B6257]">
            Carregando atendimentos, fotos e catálogo da Castros Interiores...
          </div>
        ) : (
          <>
            {/* ABA 1: PAINEL (Visão Geral + 5 Departamentos Principais + Atendimento Ativo) */}
            {activeTab === 'painel' && (
              <div className="space-y-6">
                {/* Seção de Boas-Vindas do Escritório de Agentes */}
                <div
                  className="relative overflow-hidden rounded-2xl border border-[#E5DEC9] shadow-sm bg-[#181512]"
                  style={
                    settings.officeCoverImageUpdatedAt
                      ? {
                          backgroundImage: `linear-gradient(to right, rgba(24,21,18,0.90), rgba(24,21,18,0.60)), url(/api/photos/office-cover-image.jpg?v=${encodeURIComponent(
                            settings.officeCoverImageUpdatedAt
                          )})`,
                          backgroundSize: 'cover',
                          backgroundPosition: 'center',
                        }
                      : undefined
                  }
                >
                  <div className="px-6 py-8 sm:px-10 sm:py-10">
                    <div className="flex items-center gap-4 sm:gap-5">
                      <CastrosLogo variant="mark" size={56} className="hidden sm:flex" />
                      <h1 className="text-2xl sm:text-3xl font-serif-display font-bold text-white">
                        Castros Interiores — Escritório de Agentes
                      </h1>
                    </div>
                    <p className="text-sm text-[#E5DEC9] mt-2 max-w-xl">
                      Oito assistentes virtuais cuidam do atendimento, da avaliação técnica, das compras, do financeiro, da fabricação, do marketing, da estratégia e da supervisão — cada um na sua mesa.
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('escritorio')}
                      className="mt-5 px-5 py-2.5 rounded-lg bg-[#9A7138] hover:bg-[#845E2B] text-white text-sm font-semibold shadow"
                    >
                      Entrar no escritório
                    </button>
                  </div>
                </div>

                {/* Cinco Departamentos Principais na Página Inicial */}
                <DepartmentsHub
                  attendances={attendances}
                  activeAttendance={activeAttendance}
                  materials={materials}
                  settings={settings}
                  isSaving={isSaving}
                  isAnalyzingDefects={isAnalyzingDefects}
                  isAnalyzingReuse={isAnalyzingReuse}
                  onSelectAttendance={(id) => focusAttendanceLocally(id)}
                  onNewAttendance={handleCreateNewAttendance}
                  onJumpToStep={(step) => {
                    if (activeAttendance) {
                      handleUpdateDraftLocal({
                        ...activeAttendance,
                        currentStep: step,
                      });
                    }
                  }}
                  onNavigateTab={(tab) => setActiveTab(tab)}
                  onOpenDeskInOffice={(deptId) => {
                    setPendingDeskId(deptId);
                    setActiveTab('escritorio');
                  }}
                  onRunDefectsAnalysis={handleRunDefectsAnalysis}
                  onRunReuseAnalysis={handleRunReuseAnalysis}
                  onGenerateInternalPdf={(att) =>
                    generateInternalReportPdf(att || activeAttendance!, settings)
                  }
                  onGenerateClientPdf={(att) =>
                    generateClientReportPdf(att || activeAttendance!, settings)
                  }
                  onAttendanceUpdated={(updated) => {
                    setAttendances((prev) =>
                      prev.map((a) => (a.id === updated.id ? updated : a))
                    );
                  }}
                  deviceFormFactor={deviceFormFactor}
                  stationName={stationName}
                  juliaData={juliaData}
                />

                {/* Summary KPI Strip */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="p-5 rounded-xl bg-white border border-[#E5DEC9]">
                    <p className="text-xs text-[#6B6257]">Total de Atendimentos</p>
                    <p className="text-2xl font-bold text-[#181512] mt-1 tabular-nums">
                      {attendances.length}
                    </p>
                    <p className="text-xs text-[#57534E] mt-1">
                      Gravados com fotos e histórico
                    </p>
                  </div>

                  <div className="p-5 rounded-xl bg-white border border-[#E5DEC9]">
                    <p className="text-xs text-[#6B6257]">Prontos / Em Análise</p>
                    <p className="text-2xl font-bold text-[#9A7138] mt-1 tabular-nums">
                      {
                        attendances.filter(
                          (a) =>
                            a.status === 'Pronto para análise' ||
                            a.status === 'Análise preliminar concluída' ||
                            a.status === 'Aguardando inspeção'
                        ).length
                      }
                    </p>
                    <p className="text-xs text-[#57534E] mt-1">
                      Aguardando IA ou revisão técnica
                    </p>
                  </div>

                  <div className="p-5 rounded-xl bg-white border border-[#E5DEC9]">
                    <p className="text-xs text-[#6B6257]">Revisados pelo Responsável</p>
                    <p className="text-2xl font-bold text-emerald-800 mt-1 tabular-nums">
                      {
                        attendances.filter(
                          (a) =>
                            a.reviewCompleted ||
                            a.status === 'Revisado pelo responsável' ||
                            a.status === 'Concluído'
                        ).length
                      }
                    </p>
                    <p className="text-xs text-[#57534E] mt-1">
                      Homologados para proposta final
                    </p>
                  </div>

                  <div className="p-5 rounded-xl bg-white border border-[#E5DEC9]">
                    <p className="text-xs text-[#6B6257]">Itens no Catálogo de Custos</p>
                    <p className="text-2xl font-bold text-[#181512] mt-1 tabular-nums">
                      {materials.length}
                    </p>
                    <p className="text-xs text-[#57534E] mt-1">
                      Materiais, mão de obra e frete
                    </p>
                  </div>
                </div>

                {/* Quick Selector Bar if multiple attendances */}
                {attendances.length > 0 && (
                  <div className="p-4 rounded-xl bg-white border border-[#E5DEC9] flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-xs font-semibold text-[#181512]">
                        Atendimento em Edição no Painel:
                      </span>
                      <select
                        value={activeAttendance?.id || ''}
                        onChange={(e) => setActiveAttendanceId(e.target.value)}
                        className="rounded-lg border border-[#D6CFC5] bg-[#F9F6F0] px-3 py-1.5 text-xs font-medium text-[#181512]"
                      >
                        {attendances.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.attendanceNumber} — {formatMissingText(a.clientName)} ({a.furnitureType}) [{a.status}]
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveTab('atendimentos')}
                        className="px-3 py-1.5 rounded-lg border border-[#D6CFC5] hover:bg-[#F3EFE6] text-xs font-medium text-[#181512]"
                      >
                        Ver Lista de Todos os Atendimentos
                      </button>
                    </div>
                  </div>
                )}

                {/* Active Attendance Workspace (Fabricação do Lucas vs Reforma do Pedro) */}
                {activeAttendance ? (
                  activeAttendance.orderType === 'Fabricação' ? (
                    <ManufacturingWorkspace
                      attendance={activeAttendance}
                      materialsCatalog={materials}
                      settings={settings}
                      geminiConfigured={geminiConfigured}
                      isSaving={isSaving}
                      lastSavedSuccessAt={lastSavedSuccessAt}
                      saveError={saveError}
                      onUpdateDraft={handleUpdateDraftLocal}
                      onPersistAttendance={handlePersistAttendance}
                      onUploadPhotoFile={handleUploadPhotoFile}
                      onGenerateInternalPdf={() =>
                        generateInternalReportPdf(activeAttendance, settings)
                      }
                      onGenerateClientPdf={() =>
                        generateClientReportPdf(activeAttendance, settings)
                      }
                      onNavigateToDesk={() => setActiveTab('escritorio')}
                    />
                  ) : (
                    <AttendanceWorkspace
                      attendance={activeAttendance}
                      materialsCatalog={materials}
                      settings={settings}
                      geminiConfigured={geminiConfigured}
                      isSaving={isSaving}
                      lastSavedSuccessAt={lastSavedSuccessAt}
                      saveError={saveError}
                      isAnalyzingDefects={isAnalyzingDefects}
                      isAnalyzingReuse={isAnalyzingReuse}
                      isPreparingMaterialsList={isPreparingMaterialsList}
                      aiError={aiError}
                      onNewAttendance={() => handleCreateNewAttendance('Fabricação')}
                      onUpdateDraft={handleUpdateDraftLocal}
                      onPersistAttendance={handlePersistAttendance}
                      onUploadPhotoFile={handleUploadPhotoFile}
                      onRunDefectsAnalysis={handleRunDefectsAnalysis}
                      onRunReuseAnalysis={handleRunReuseAnalysis}
                      onPrepareMaterialsList={handlePrepareMaterialsList}
                      onGenerateInternalPdf={() =>
                        generateInternalReportPdf(activeAttendance, settings)
                      }
                      onGenerateClientPdf={() =>
                        generateClientReportPdf(activeAttendance, settings)
                      }
                      onGenerateShoppingListPdf={async () => {
                        const latestList =
                          activeAttendance.materialsLists?.[
                            activeAttendance.materialsLists.length - 1
                          ];
                        if (!latestList) {
                          setAiError(
                            'Nenhuma lista de materiais preparada ainda. Clique em "Preparar Materiais da Reforma" antes de imprimir.'
                          );
                          return;
                        }
                        await generateShoppingListPdf(
                          activeAttendance,
                          latestList,
                          settings,
                          currentUser?.displayName || currentUser?.email || undefined
                        );
                      }}
                      onApproveProposal={handleApproveProposal}
                      onSendPurchaseRequest={handleSendPurchaseRequest}
                      isSendingPurchaseRequest={isSendingPurchaseRequest}
                    />
                  )
                ) : (
                  <div className="rounded-xl bg-white border border-[#E5DEC9] p-10 text-center space-y-4">
                    <h2 className="text-xl font-serif-display font-bold text-[#181512]">
                      Nenhum atendimento cadastrado no momento
                    </h2>
                    <p className="text-xs text-[#6B6257] max-w-md mx-auto">
                      A base de atendimentos está limpa. Clique no botão abaixo para iniciar o atendimento <strong className="text-[#181512]">CI-2026-0001</strong> no Computador, Tablet ou Celular.
                    </p>
                    <div className="pt-2 flex justify-center">
                      <button
                        type="button"
                        onClick={() => handleCreateNewAttendance('Reforma')}
                        disabled={isSaving}
                        className="px-5 py-2.5 rounded-lg bg-[#9A7138] hover:bg-[#845E2B] text-white text-xs font-semibold flex items-center gap-2"
                      >
                        <Plus className="w-4 h-4" />
                        Novo atendimento
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ABA: ESCRITÓRIO DE AGENTES (Mesas e Funções Operacionais) */}
            {activeTab === 'escritorio' && (
              <OfficeDesksHub
                attendances={attendances}
                materialsCatalog={materials}
                onMaterialsUpdated={setMaterials}
                settings={settings}
                activeAttendanceId={activeAttendanceId}
                onSelectAttendance={(id) => focusAttendanceLocally(id)}
                onUpdateAttendance={(updated) => {
                  setAttendances((prev) =>
                    prev.map((a) => (a.id === updated.id ? updated : a))
                  );
                }}
                onNavigateTab={(tab) => setActiveTab(tab)}
                onCreateOrder={handleCreateOrderFromCarla}
                onJumpToStep={(step) => {
                  if (activeAttendance) {
                    handleUpdateDraftLocal({
                      ...activeAttendance,
                      currentStep: step,
                    });
                  }
                }}
                initialDeskId={pendingDeskId}
                onDeskIdConsumed={() => setPendingDeskId(null)}
              />
            )}

            {/* ABA 2: ATENDIMENTOS (Lista, Filtro e Abertura) */}
            {activeTab === 'atendimentos' && (
              <div className="space-y-6">
                <div className="rounded-xl bg-white border border-[#E5DEC9] p-6 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-[#EFECE6]">
                    <div>
                      <h1 className="text-2xl font-serif-display font-bold text-[#181512]">
                        Gestão de Atendimentos ({attendances.length})
                      </h1>
                      <p className="text-xs text-[#6B6257]">
                        Cada atendimento mantém suas próprias fotos, análises, revisões e orçamentos de forma isolada e persistente.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 self-start">
                      {attendances.length > 0 && (
                        <>
                          {confirmClearAll ? (
                            <div className="flex items-center gap-2 bg-red-50 border border-red-200 px-3 py-1.5 rounded-lg text-xs">
                              <span className="text-red-900 font-semibold">
                                Confirmar exclusão de todos ({attendances.length})?
                              </span>
                              <button
                                type="button"
                                onClick={handleDeleteAllAttendances}
                                disabled={isSaving}
                                className="px-2.5 py-1 rounded bg-red-700 hover:bg-red-800 text-white font-semibold"
                              >
                                Sim, excluir tudo
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmClearAll(false)}
                                className="px-2 py-1 rounded border border-red-200 bg-white text-[#181512]"
                              >
                                Cancelar
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmClearAll(true)}
                              className="px-3.5 py-2.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-800 text-xs font-semibold flex items-center gap-1.5"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Excluir todos os atendimentos
                            </button>
                          )}
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => handleCreateNewAttendance('Reforma')}
                        className="px-4 py-2.5 rounded-lg bg-[#9A7138] hover:bg-[#845E2B] text-white text-xs font-semibold flex items-center gap-2"
                      >
                        <Plus className="w-4 h-4" />
                        Novo atendimento
                      </button>
                    </div>
                  </div>

                  {/* Abas de situação do atendimento — encerrados saem da lista padrão
                      ("Ativos"), mas nunca somem: continuam em "Encerrados"/"Todos". */}
                  <div className="flex flex-wrap gap-2">
                    {([
                      ['ativos', `Ativos (${attendanceStageCounts.ativos})`],
                      ['aguardando_retorno', `Aguardando retorno (${attendanceStageCounts.aguardando_retorno})`],
                      ['encerrados', `Encerrados (${attendanceStageCounts.encerrados})`],
                      ['todos', `Todos (${attendances.length})`],
                    ] as const).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setAttendanceStageTab(key)}
                        className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                          attendanceStageTab === key
                            ? 'bg-[#9A7138] text-white border-[#9A7138]'
                            : 'bg-white text-[#6B6257] border-[#D6CFC5] hover:bg-[#FAF8F5]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {/* Search & Filter */}
                  <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-[#6B6257] absolute left-3 top-2.5" />
                      <input
                        type="text"
                        value={attendanceSearch}
                        onChange={(e) => setAttendanceSearch(e.target.value)}
                        placeholder="Buscar por número (CI-2026-...), cliente, telefone ou tipo de móvel..."
                        className="w-full rounded-lg border border-[#D6CFC5] pl-9 pr-3 py-2 text-xs"
                      />
                    </div>
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="rounded-lg border border-[#D6CFC5] bg-[#F9F6F0] px-3 py-2 text-xs font-medium"
                    >
                      <option value="TODOS">Todos os Estados</option>
                      <option value="Rascunho">Rascunho</option>
                      <option value="Aguardando fotos">Aguardando fotos</option>
                      <option value="Pronto para análise">Pronto para análise</option>
                      <option value="Análise preliminar concluída">
                        Análise preliminar concluída
                      </option>
                      <option value="Aguardando inspeção">Aguardando inspeção</option>
                      <option value="Revisado pelo responsável">
                        Revisado pelo responsável
                      </option>
                      <option value="Concluído">Concluído</option>
                    </select>
                  </div>

                  {/* Table of Attendances */}
                  <div className="overflow-x-auto border border-[#E5DEC9] rounded-xl">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-[#181512] text-[#F9F6F0]">
                          <th className="py-3 px-3.5">Nº Atendimento</th>
                          <th className="py-3 px-3.5">Cliente / Telefone</th>
                          <th className="py-3 px-3.5">Móvel</th>
                          <th className="py-3 px-3.5">Fotos</th>
                          <th className="py-3 px-3.5">Estado</th>
                          <th className="py-3 px-3.5">Responsável atual</th>
                          <th className="py-3 px-3.5">Situação do atendimento</th>
                          <th className="py-3 px-3.5">Resultado da negociação</th>
                          <th className="py-3 px-3.5">Última movimentação</th>
                          <th className="py-3 px-3.5">Encerramento</th>
                          <th className="py-3 px-3.5 text-right">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EFECE6]">
                        {filteredAttendances.map((att) => (
                          <tr
                            key={att.id}
                            className={`hover:bg-[#FAF7F2] ${
                              att.id === activeAttendanceId ? 'bg-[#FAF6EE]' : ''
                            }`}
                          >
                            <td className="py-3 px-3.5 font-mono font-semibold text-[#181512]">
                              <div>{att.attendanceNumber}</div>
                              <span
                                className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold mt-1 ${
                                  att.orderType === 'Fabricação'
                                    ? 'bg-blue-100 text-blue-900 border border-blue-200'
                                    : 'bg-amber-100 text-amber-900 border border-amber-200'
                                }`}
                              >
                                {att.orderType === 'Fabricação' ? 'Fabricação (Lucas)' : 'Reforma (Pedro)'}
                              </span>
                              {att.requestType && (
                                <div className="text-[10px] text-[#6B6257] mt-1 normal-case">
                                  {REQUEST_TYPE_LABELS[att.requestType] || att.requestType}
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-3.5">
                              <div className="font-semibold text-[#181512]">
                                {formatMissingText(att.clientName)}
                              </div>
                              <div className="text-[#6B6257] tabular-nums">
                                {formatMissingText(att.clientPhone)}
                              </div>
                            </td>
                            <td className="py-3 px-3.5 text-[#292524]">
                              {formatMissingText(att.furnitureType)}
                            </td>
                            <td className="py-3 px-3.5 text-[#292524] font-mono font-bold">
                              {att.attendanceNumber || 'N/A'}
                            </td>
                            <td className="py-3 px-3.5 font-medium text-[#9A7138]">
                              {att.status}
                            </td>
                            <td className="py-3 px-3.5 text-[#292524]">
                              {att.currentDesk ? (DESK_LABELS[att.currentDesk] || att.currentDesk) : 'Não atribuído'}
                            </td>
                            <td className="py-3 px-3.5">
                              {(() => {
                                const stage = deriveAttendanceStage(att);
                                const stageStyle =
                                  stage === 'encerrado'
                                    ? 'bg-stone-200 text-stone-800'
                                    : stage === 'aguardando_cliente'
                                    ? 'bg-amber-100 text-amber-800'
                                    : stage === 'aguardando_equipe'
                                    ? 'bg-blue-100 text-blue-800'
                                    : 'bg-emerald-100 text-emerald-800';
                                return (
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${stageStyle}`}>
                                    {ATTENDANCE_STAGE_LABELS[stage]}
                                  </span>
                                );
                              })()}
                            </td>
                            <td className="py-3 px-3.5 text-[#292524]">
                              {NEGOTIATION_RESULT_LABELS[getLiveNegotiationResult(att)]}
                            </td>
                            <td className="py-3 px-3.5 text-[#6B6257] tabular-nums">
                              {(() => {
                                const d = new Date(att.updatedAt);
                                return isNaN(d.getTime()) ? 'Data não informada' : d.toLocaleString('pt-BR');
                              })()}
                            </td>
                            <td className="py-3 px-3.5 text-[#6B6257] tabular-nums">
                              {(() => {
                                if (!att.closure) return '—';
                                if (att.closure.effectiveClosedAtUnknown || !att.closure.effectiveClosedAt) {
                                  return 'Data desconhecida';
                                }
                                const d = new Date(att.closure.effectiveClosedAt);
                                return isNaN(d.getTime()) ? 'Data desconhecida' : d.toLocaleDateString('pt-BR');
                              })()}
                            </td>
                            <td className="py-3 px-3.5 text-right">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    focusAttendanceLocally(att.id);
                                    setActiveTab('painel');
                                  }}
                                  className="px-3 py-1.5 rounded bg-[#181512] hover:bg-[#2E2722] text-white font-medium flex items-center gap-1"
                                >
                                  <FolderOpen className="w-3.5 h-3.5" />
                                  Abrir Fluxo
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteAttendance(att.id)}
                                  className="p-1.5 text-red-700 hover:text-red-900 rounded"
                                  title="Excluir atendimento"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Also show active attendance below so the user can edit directly on the Atendimentos tab */}
                {activeAttendance && (() => {
                  const type = activeAttendance.orderType || 'Reforma';
                  if (type === 'Fabricação') {
                    return (
                      <ManufacturingWorkspace
                        attendance={activeAttendance}
                        materialsCatalog={materials}
                        settings={settings}
                        geminiConfigured={geminiConfigured}
                        isSaving={isSaving}
                        lastSavedSuccessAt={lastSavedSuccessAt}
                        saveError={saveError}
                        onUpdateDraft={handleUpdateDraftLocal}
                        onPersistAttendance={handlePersistAttendance}
                        onUploadPhotoFile={handleUploadPhotoFile}
                        onGenerateInternalPdf={() =>
                          generateInternalReportPdf(activeAttendance, settings)
                        }
                        onGenerateClientPdf={() =>
                          generateClientReportPdf(activeAttendance, settings)
                        }
                        onNavigateToDesk={() => setActiveTab('escritorio')}
                      />
                    );
                  } else {
                    return (
                      <AttendanceWorkspace
                        attendance={activeAttendance}
                        materialsCatalog={materials}
                        settings={settings}
                        geminiConfigured={geminiConfigured}
                        isSaving={isSaving}
                        lastSavedSuccessAt={lastSavedSuccessAt}
                        saveError={saveError}
                        isAnalyzingDefects={isAnalyzingDefects}
                        isAnalyzingReuse={isAnalyzingReuse}
                        isPreparingMaterialsList={isPreparingMaterialsList}
                        aiError={aiError}
                        onNewAttendance={handleCreateNewAttendance}
                        onUpdateDraft={handleUpdateDraftLocal}
                        onPersistAttendance={handlePersistAttendance}
                        onUploadPhotoFile={handleUploadPhotoFile}
                        onRunDefectsAnalysis={handleRunDefectsAnalysis}
                        onRunReuseAnalysis={handleRunReuseAnalysis}
                        onPrepareMaterialsList={handlePrepareMaterialsList}
                        onGenerateInternalPdf={() =>
                          generateInternalReportPdf(activeAttendance, settings)
                        }
                        onGenerateClientPdf={() =>
                          generateClientReportPdf(activeAttendance, settings)
                        }
                        onGenerateShoppingListPdf={async () => {
                          const latestList =
                            activeAttendance.materialsLists?.[
                              activeAttendance.materialsLists.length - 1
                            ];
                          if (!latestList) {
                            setAiError(
                              'Nenhuma lista de materiais preparada ainda. Clique em "Preparar Materiais da Reforma" antes de imprimir.'
                            );
                            return;
                          }
                          await generateShoppingListPdf(
                            activeAttendance,
                            latestList,
                            settings,
                            currentUser?.displayName || currentUser?.email || undefined
                          );
                        }}
                        onApproveProposal={handleApproveProposal}
                        onSendPurchaseRequest={handleSendPurchaseRequest}
                        isSendingPurchaseRequest={isSendingPurchaseRequest}
                      />
                    );
                  }
                })()}
              </div>
            )}

            {/* ABA 3: CLIENTES */}
            {activeTab === 'clientes' && (
              <section className="rounded-xl bg-white border border-[#E5DEC9] p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-[#EFECE6]">
                  <div>
                    <h1 className="text-2xl font-serif-display font-bold text-[#181512]">
                      Base de Clientes Atendidos ({clientsSummary?.length || 0})
                    </h1>
                    <p className="text-xs text-[#6B6257]">
                      Histórico consolidado de clientes, móveis avaliados e acesso rápido aos atendimentos.
                    </p>
                  </div>
                  <div className="flex items-center gap-3 w-full sm:w-auto">
                    <div className="relative w-full sm:w-72">
                      <Search className="w-4 h-4 text-[#6B6257] absolute left-3 top-2.5" />
                      <input
                        type="text"
                        value={clientSearch}
                        onChange={(e) => setClientSearch(e.target.value)}
                        placeholder="Filtrar por nome ou telefone..."
                        className="w-full rounded-lg border border-[#D6CFC5] pl-9 pr-3 py-2 text-xs"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddClientFormOpen((prev) => !prev);
                        setAddClientError(null);
                      }}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#181512] hover:bg-[#2A2420] text-white text-xs font-semibold whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Adicionar Cliente
                    </button>
                  </div>
                </div>

                {isAddClientFormOpen && (
                  <div className="p-5 rounded-xl bg-[#FAF8F5] border border-[#E5DEC9] space-y-3">
                    <p className="text-xs text-[#6B6257]">
                      Cadastre um contato que ainda não tem atendimento registrado (ex.: cliente de fora
                      indicado, ou alguém que você quer incluir na lista de divulgação da Júlia pelo
                      WhatsApp). Só use pra quem realmente é cliente ou concordou em receber mensagens.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        value={newClientName}
                        onChange={(e) => setNewClientName(e.target.value)}
                        placeholder="Nome do cliente *"
                        className="rounded-lg border border-[#D6CFC5] px-3 py-2 text-xs"
                      />
                      <input
                        type="text"
                        value={newClientPhone}
                        onChange={(e) => setNewClientPhone(e.target.value)}
                        placeholder="Telefone (com DDD)"
                        className="rounded-lg border border-[#D6CFC5] px-3 py-2 text-xs"
                      />
                      <input
                        type="email"
                        value={newClientEmail}
                        onChange={(e) => setNewClientEmail(e.target.value)}
                        placeholder="E-mail (opcional)"
                        className="rounded-lg border border-[#D6CFC5] px-3 py-2 text-xs"
                      />
                    </div>
                    {addClientError && (
                      <p className="text-xs text-red-700">{addClientError}</p>
                    )}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleCreateClientManually}
                        disabled={isSavingNewClient}
                        className="px-3.5 py-2 rounded-lg bg-[#9A7138] hover:bg-[#845E2B] disabled:opacity-60 text-white text-xs font-semibold"
                      >
                        {isSavingNewClient ? 'Salvando...' : 'Salvar Cliente'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsAddClientFormOpen(false);
                          setAddClientError(null);
                        }}
                        className="px-3.5 py-2 rounded-lg border border-[#D6CFC5] text-[#6B6257] text-xs font-semibold"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {clientsSummary.map((client) => (
                    <div
                      key={client.id}
                      className="p-5 rounded-xl bg-[#FAF8F5] border border-[#E5DEC9] flex flex-col justify-between space-y-4"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <h3 className="text-base font-bold text-[#181512]">
                            {client.name}
                          </h3>
                          <span className="text-xs text-[#6B6257] tabular-nums">
                            {client.phone}
                          </span>
                        </div>
                        {client.address && (client.address.street || client.address.neighborhood || client.address.city) ? (
                          <p className="text-[11px] text-[#6B6257] mt-0.5">
                            {[
                              [client.address.street, client.address.number].filter(Boolean).join(', '),
                              client.address.complement,
                              client.address.neighborhood,
                              [client.address.city, client.address.state].filter(Boolean).join('/'),
                              client.address.cep ? `CEP ${client.address.cep}` : undefined,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        ) : (
                          <p className="text-[11px] text-amber-700 mt-0.5">Endereço não cadastrado</p>
                        )}
                        <p className="text-xs text-[#57534E] mt-1">
                          {client.attendancesCount} atendimento(s) registrado(s) · Última atualização em{' '}
                          {new Date(client.lastUpdate).toLocaleDateString('pt-BR')}
                        </p>

                        <div className="mt-3 space-y-2">
                          {client.attendances.map((att) => (
                            <div
                              key={att.id}
                              className="p-2.5 rounded-lg bg-white border border-[#E5DEC9] flex items-center justify-between text-xs"
                            >
                              <div>
                                <span className="font-mono font-semibold text-[#181512]">
                                  {att.attendanceNumber}
                                </span>
                                <span aria-hidden="true"> · </span>
                                <span>{att.furnitureType}</span>
                                <span aria-hidden="true"> · </span>
                                <span className="text-[#9A7138]">{att.status}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  focusAttendanceLocally(att.id);
                                  setActiveTab('painel');
                                }}
                                className="text-xs font-semibold text-[#181512] underline hover:text-[#9A7138]"
                              >
                                Abrir
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* ABA 4: MATERIAIS, PREÇOS E SUPRIMENTOS (9 CATEGORIAS INTEGRADAS) */}
            {activeTab === 'materiais' && (
              <RawMaterialsAndPricing
                materials={materials}
                attendances={attendances}
                onSaveMaterial={handleSaveRichMaterial}
                onDeleteMaterial={handleDeleteMaterial}
                onRecalculateBudgets={handleRecalculateBudgetsFromCatalog}
                onMergeDuplicateMaterials={handleMergeDuplicateMaterials}
              />
            )}

            {/* ABA 5: RELATÓRIOS PDF A4 */}
            {activeTab === 'relatorios' && (
              <section className="rounded-xl bg-white border border-[#E5DEC9] p-6 space-y-6">
                <div className="pb-4 border-b border-[#EFECE6]">
                  <h1 className="text-2xl font-serif-display font-bold text-[#181512]">
                    Central de Relatórios PDF A4 — Castros Interiores
                  </h1>
                  <p className="text-xs text-[#6B6257]">
                    Gere e baixe o Relatório Técnico Interno (com custos internos e diagnóstico completo) ou o Relatório do Cliente (com proposta, fotos e condições comerciais, sem expor custos internos).
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  {attendances.map((att) => {
                    const summary = calculateBudgetSummary(att.budget);
                    const isConfirmed =
                      att.reviewCompleted && att.budget.confirmedByResponsible;
                    const firstPhoto = att.photos[0];

                    return (
                      <div
                        key={att.id}
                        className="p-5 rounded-xl bg-[#FAF8F5] border border-[#E5DEC9] flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                      >
                        <div className="flex flex-col sm:flex-row items-start gap-4">
                          {firstPhoto && (
                            <div className="w-28 h-20 rounded-lg overflow-hidden border border-[#D6CFC5] shrink-0 bg-[#EDE7DC]">
                              <ResilientImage
                                src={
                                  firstPhoto.imageUrl ||
                                  firstPhoto.thumbnailDataUrl ||
                                  ''
                                }
                                alt={att.furnitureType}
                                className="w-full h-full object-cover"
                              />
                            </div>
                          )}
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B6257]">
                              <span className="font-mono font-bold text-[#181512]">
                                {att.attendanceNumber}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{att.status}</span>
                              <span aria-hidden="true">·</span>
                              <span>
                                {isConfirmed
                                  ? `Homologado por ${att.reviewerName}`
                                  : 'Avaliação Preliminar (inclui aviso automático no PDF)'}
                              </span>
                            </div>
                            <h3 className="text-base font-bold text-[#181512]">
                              {formatMissingText(att.clientName)} —{' '}
                              {formatMissingText(att.furnitureType)}
                            </h3>
                            <p className="text-xs text-[#57534E]">
                              Fotos: {att.photos?.length || 0} · Proposta Selecionada:{' '}
                              <strong>{att.selectedProposalTier}</strong> · Custo Interno:{' '}
                              <span className="tabular-nums font-semibold">
                                {formatCurrencyBRL(summary.totalInternalCostCents)}
                                {summary.hasAnyPendingItems ? ' (parcial)' : ''}
                              </span>{' '}
                              · Preço de Venda:{' '}
                              <span className="tabular-nums font-semibold">
                                {formatCurrencyBRL(summary.sellingPriceCents)}
                              </span>
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              focusAttendanceLocally(att.id);
                              setActiveTab('painel');
                            }}
                            className="px-3.5 py-2 rounded-lg border border-[#D6CFC5] bg-white hover:bg-[#F3EFE6] text-xs font-medium text-[#181512]"
                          >
                            Revisar Atendimento
                          </button>
                          <button
                            type="button"
                            onClick={() => generateInternalReportPdf(att, settings)}
                            className="px-4 py-2 rounded-lg bg-[#1F5E3B] hover:bg-[#184B2F] text-white text-xs font-semibold flex items-center gap-1.5"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Gerar relatório interno (PDF)
                          </button>
                          <button
                            type="button"
                            onClick={() => generateClientReportPdf(att, settings)}
                            className="px-4 py-2 rounded-lg bg-[#9A7138] hover:bg-[#845E2B] text-white text-xs font-semibold flex items-center gap-1.5"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Gerar relatório do cliente (PDF)
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* ABA ESPECIAL: CENTRAL DE AGENTES IA & POSTOS */}
            {activeTab === 'agentes' && (
              <AgentsControlPanel
                attendances={attendances}
                activeAttendance={activeAttendance}
                onSelectAttendance={(id) => focusAttendanceLocally(id)}
                settings={settings}
                onSaveSettings={handlePersistSettings}
                isSavingSettings={isSaving}
                onRunDefectsAgent={async () => {
                  await handleRunDefectsAnalysis();
                  setActiveTab('painel');
                }}
                onRunReuseAndProposalsAgent={async () => {
                  await handleRunReuseAnalysis();
                  setActiveTab('painel');
                }}
                isAnalyzingDefects={isAnalyzingDefects}
                isAnalyzingReuse={isAnalyzingReuse}
                deviceFormFactor={deviceFormFactor}
                stationName={stationName}
                onActivateStationMode={handleActivateStationMode}
                onAttendanceUpdated={(updated) => {
                  setAttendances((prev) =>
                    prev.map((a) => (a.id === updated.id ? updated : a))
                  );
                }}
              />
            )}

            {/* ABA: MANUAL E AJUDA */}
            {activeTab === 'manual' && <ManualAjuda />}

            {/* ABA 6: CONFIGURAÇÕES */}
            {activeTab === 'configuracoes' && (
              <section className="rounded-xl bg-white border border-[#E5DEC9] p-6 space-y-6">
                <div className="pb-4 border-b border-[#EFECE6]">
                  <h1 className="text-2xl font-serif-display font-bold text-[#181512]">
                    Configurações do Sistema e Modelo Claude
                  </h1>
                  <p className="text-xs text-[#6B6257]">
                    Configure os parâmetros operacionais da Castros Interiores e o modelo Claude utilizado no servidor. O sistema nunca inventa CNPJ, endereço ou assinatura nos relatórios.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#F9F6F0] border border-[#E5DEC9] space-y-2 text-xs">
                  <div className="flex items-center gap-2 font-semibold text-[#181512]">
                    {geminiConfigured ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-700" />
                        <span>
                          Integração com Claude no Servidor: Ativa (variável ANTHROPIC_API_KEY detectada com segurança no servidor)
                        </span>
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="w-4 h-4 text-amber-700" />
                        <span>
                          Integração com Claude no Servidor: Pendente (configure ANTHROPIC_API_KEY no painel Secrets do ambiente)
                        </span>
                      </>
                    )}
                  </div>
                  <p className="text-[#57534E]">
                    As chamadas à IA são executadas exclusivamente no servidor Express (<code className="font-mono">/api/ai/analyze-defects</code> e <code className="font-mono">/api/ai/analyze-reuse</code>), enviando os bytes reais das imagens sem expor a chave no navegador.
                  </p>
                </div>

                {/* Diagnóstico do WhatsApp — este app não tem sistema de login por usuário,
                    então "acesso restrito" aqui significa só "fica na aba de Configurações",
                    não um controle de acesso de verdade. Nunca mostra token/segredo, só
                    presença de variável, status e os últimos eventos de webhook recebidos. */}
                <div className="p-4 rounded-xl bg-[#F9F6F0] border border-[#E5DEC9] space-y-3 text-xs">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <h3 className="font-bold text-[#181512]">Diagnóstico do WhatsApp (canal oficial)</h3>
                    <button
                      type="button"
                      onClick={handleVerifyWhatsAppConnection}
                      disabled={isVerifyingWhatsApp}
                      className="px-2.5 py-1.5 rounded border border-[#9A7138] text-[#9A7138] text-[10px] font-semibold hover:bg-[#9A7138]/10 disabled:opacity-50"
                    >
                      {isVerifyingWhatsApp ? 'Verificando...' : 'Verificar conexão agora'}
                    </button>
                  </div>

                  {!whatsappDiagnostics ? (
                    <p className="text-[#6B6257]">Carregando diagnóstico...</p>
                  ) : (
                    <>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {([
                          ['YCLOUD_WEBHOOK_SECRET', whatsappDiagnostics.config.webhookSecret],
                          ['YCLOUD_API_KEY', whatsappDiagnostics.config.apiKey],
                          ['YCLOUD_WHATSAPP_FROM', whatsappDiagnostics.config.fromNumber],
                        ] as const).map(([label, present]) => (
                          <div
                            key={label}
                            className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg border ${
                              present
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                                : 'bg-amber-50 border-amber-200 text-amber-900'
                            }`}
                          >
                            {present ? <Check className="w-3 h-3 shrink-0" /> : <AlertTriangle className="w-3 h-3 shrink-0" />}
                            <span className="font-mono text-[9.5px] truncate">{label}</span>
                          </div>
                        ))}
                      </div>

                      {!whatsappDiagnostics.config.webhookSecret && (
                        <p className="text-red-800 bg-red-50 border border-red-200 rounded px-2 py-1.5">
                          Sem YCLOUD_WEBHOOK_SECRET configurada, todo evento recebido no webhook está sendo
                          recusado (HTTP 401) — nenhuma mensagem real de cliente consegue ser processada até essa
                          variável ser configurada no servidor.
                        </p>
                      )}

                      <p className="text-[#57534E]">
                        Callback: <code className="font-mono">{whatsappDiagnostics.webhookCallbackPath}</code>
                      </p>

                      {whatsappDiagnostics.integrationStatus && (
                        <p className="text-[#57534E]">
                          Última verificação de conexão:{' '}
                          <strong>{whatsappDiagnostics.integrationStatus.state}</strong>
                          {whatsappDiagnostics.integrationStatus.accountLabel &&
                            ` (${whatsappDiagnostics.integrationStatus.accountLabel})`}
                          {whatsappDiagnostics.integrationStatus.errorMessage &&
                            ` — ${whatsappDiagnostics.integrationStatus.errorMessage}`}
                          {whatsappDiagnostics.integrationStatus.lastCheckedAt &&
                            ` em ${new Date(whatsappDiagnostics.integrationStatus.lastCheckedAt).toLocaleString('pt-BR')}`}
                        </p>
                      )}

                      <div className="pt-2 border-t border-[#E5DEC9]">
                        <p className="font-semibold text-[#181512] mb-1">Último evento recebido no webhook</p>
                        {whatsappDiagnostics.lastEvent ? (
                          <div className="space-y-0.5 text-[#57534E]">
                            <p>{new Date(whatsappDiagnostics.lastEvent.receivedAt).toLocaleString('pt-BR')}</p>
                            <p>
                              Assinatura:{' '}
                              <strong>
                                {whatsappDiagnostics.lastEvent.signatureStatus === 'valida'
                                  ? 'válida'
                                  : whatsappDiagnostics.lastEvent.signatureStatus === 'invalida_processada_mesmo_assim'
                                  ? 'inválida — processada mesmo assim (modo temporário, ver suporte YCloud)'
                                  : whatsappDiagnostics.lastEvent.signatureStatus === 'invalida'
                                  ? 'inválida'
                                  : 'rejeitado — sem YCLOUD_WEBHOOK_SECRET'}
                              </strong>
                            </p>
                            <p>
                              {whatsappDiagnostics.lastEvent.messagesFound} mensagem(ns) encontrada(s),{' '}
                              {whatsappDiagnostics.lastEvent.messagesProcessed} processada(s),{' '}
                              {whatsappDiagnostics.lastEvent.messagesDuplicated} duplicada(s) (já tinha chegado antes)
                            </p>
                            {whatsappDiagnostics.lastEvent.attendanceIdsTouched.length > 0 && (
                              <p>Atendimento(s) afetado(s): {whatsappDiagnostics.lastEvent.attendanceIdsTouched.join(', ')}</p>
                            )}
                            {whatsappDiagnostics.lastEvent.errorMessage && (
                              <p className="text-red-700">Erro: {whatsappDiagnostics.lastEvent.errorMessage}</p>
                            )}
                            {whatsappDiagnostics.lastEvent.firestoreSyncError && (
                              <p className="text-amber-700">
                                A mensagem foi salva localmente, mas o backup no Firestore falhou:{' '}
                                {whatsappDiagnostics.lastEvent.firestoreSyncError}
                              </p>
                            )}
                          </div>
                        ) : (
                          <p className="text-[#6B6257]">
                            Nenhum evento chegou neste webhook ainda (ou o servidor foi reiniciado desde então — o
                            diagnóstico não é persistido em disco entre reinícios sem volume permanente).
                          </p>
                        )}
                      </div>

                      {whatsappDiagnostics.firestoreBackup && (
                        <div className="pt-2 border-t border-[#E5DEC9]">
                          <p className="font-semibold text-[#181512] mb-1">Backup no Firestore (restaurado quando a instância sobe sem disco local)</p>
                          <p
                            className={
                              whatsappDiagnostics.firestoreBackup.critical
                                ? 'text-red-900 bg-red-100 border border-red-300 rounded px-2 py-1.5 font-semibold'
                                : whatsappDiagnostics.firestoreBackup.nearLimit
                                ? 'text-red-800 bg-red-50 border border-red-200 rounded px-2 py-1.5'
                                : 'text-[#57534E]'
                            }
                          >
                            {whatsappDiagnostics.firestoreBackup.bytes.toLocaleString('pt-BR')} de{' '}
                            {whatsappDiagnostics.firestoreBackup.limitBytes.toLocaleString('pt-BR')} bytes usados (
                            {whatsappDiagnostics.firestoreBackup.percentUsed}% do limite por documento do Firestore)
                            {whatsappDiagnostics.firestoreBackup.critical ? (
                              <>
                                {' '}— CRÍTICO: a qualquer momento uma gravação pode ser rejeitada por exceder o limite
                                de 1 documento do Firestore. Quando isso acontecer, o backup para de funcionar
                                completamente (silenciosamente, só no log) até os dados serem migrados para coleções
                                separadas. Recomendado tratar como prioridade, não como aviso futuro.
                              </>
                            ) : whatsappDiagnostics.firestoreBackup.nearLimit ? (
                              <>
                                {' '}— próximo do limite. Acima dele, o backup passa a falhar silenciosamente (só visível
                                no log do servidor) e um redeploy ou reinício sem disco local perde os dados mais
                                recentes. É necessário migrar para coleções separadas em breve.
                              </>
                            ) : null}
                          </p>
                        </div>
                      )}

                      {whatsappDiagnostics.juliaDataBackup && (
                        <div className="pt-2 border-t border-[#E5DEC9]">
                          <p className="font-semibold text-[#181512] mb-1">Dados da Júlia no Firestore (documento próprio, separado do backup acima)</p>
                          <p
                            className={
                              whatsappDiagnostics.juliaDataBackup.critical
                                ? 'text-red-900 bg-red-100 border border-red-300 rounded px-2 py-1.5 font-semibold'
                                : whatsappDiagnostics.juliaDataBackup.nearLimit
                                ? 'text-red-800 bg-red-50 border border-red-200 rounded px-2 py-1.5'
                                : 'text-[#57534E]'
                            }
                          >
                            {whatsappDiagnostics.juliaDataBackup.bytes.toLocaleString('pt-BR')} de{' '}
                            {whatsappDiagnostics.juliaDataBackup.limitBytes.toLocaleString('pt-BR')} bytes usados (
                            {whatsappDiagnostics.juliaDataBackup.percentUsed}% do limite por documento do Firestore)
                            {whatsappDiagnostics.juliaDataBackup.critical ? (
                              <> — CRÍTICO: a biblioteca/campanhas da Júlia por si só já está perto do limite de 1 documento do Firestore.</>
                            ) : whatsappDiagnostics.juliaDataBackup.nearLimit ? (
                              <> — próximo do limite deste documento.</>
                            ) : null}
                          </p>
                        </div>
                      )}

                      {whatsappDiagnostics.recentEvents.length > 1 && (
                        <details className="pt-1">
                          <summary className="cursor-pointer text-[#9A7138] font-semibold">
                            Eventos recentes ({whatsappDiagnostics.recentEvents.length})
                          </summary>
                          <div className="mt-1.5 space-y-1 max-h-40 overflow-y-auto">
                            {whatsappDiagnostics.recentEvents.map((ev) => (
                              <p key={ev.id} className="text-[10px] text-[#6B6257]">
                                {new Date(ev.receivedAt).toLocaleString('pt-BR')} — {ev.signatureStatus} —{' '}
                                {ev.messagesProcessed}/{ev.messagesFound} processada(s)
                                {ev.errorMessage ? ` — erro: ${ev.errorMessage}` : ''}
                                {ev.firestoreSyncError ? ` — backup no Firestore falhou: ${ev.firestoreSyncError}` : ''}
                              </p>
                            ))}
                          </div>
                        </details>
                      )}
                    </>
                  )}
                </div>

                {/* Integrações oficiais Instagram/Facebook — mesma lógica honesta do WhatsApp
                    acima: "Conectado" só depois de uma verificação real contra a Graph API. */}
                <div className="p-4 rounded-xl bg-[#F9F6F0] border border-[#E5DEC9] space-y-3 text-xs">
                  <h3 className="font-bold text-[#181512]">Integrações Oficiais (Meta Graph API)</h3>
                  <p className="text-[#57534E]">
                    Publicação automática real no Instagram e Facebook exige <code className="font-mono">META_ACCESS_TOKEN</code> +{' '}
                    <code className="font-mono">META_IG_BUSINESS_ACCOUNT_ID</code> (Instagram) ou{' '}
                    <code className="font-mono">META_PAGE_ID</code> (Facebook) configurados no servidor, além de{' '}
                    <code className="font-mono">APP_URL</code> (endereço público do app, usado pra Graph API buscar a imagem).
                  </p>
                  {(['instagram', 'facebook'] as const).map((channel) => {
                    const status = settings.integrations?.[channel];
                    const isVerifying = channel === 'instagram' ? isVerifyingInstagram : isVerifyingFacebook;
                    return (
                      <div key={channel} className="flex items-center justify-between flex-wrap gap-2 pt-2 border-t border-[#E5DEC9] first:border-t-0 first:pt-0">
                        <div className="flex items-center gap-2">
                          {status?.state === 'conectado' ? (
                            <Check className="w-4 h-4 text-emerald-700" />
                          ) : (
                            <AlertTriangle className="w-4 h-4 text-amber-700" />
                          )}
                          <span className="font-semibold text-[#181512] capitalize">{channel}</span>
                          <span className="text-[#6B6257]">
                            {status?.state === 'conectado'
                              ? `Conectado${status.accountLabel ? ` (${status.accountLabel})` : ''}`
                              : status?.errorMessage || 'Não verificado ainda'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleVerifyIntegrationConnection(channel)}
                          disabled={isVerifying}
                          className="px-2.5 py-1.5 rounded border border-[#9A7138] text-[#9A7138] text-[10px] font-semibold hover:bg-[#9A7138]/10 disabled:opacity-50"
                        >
                          {isVerifying ? 'Verificando...' : 'Verificar conexão agora'}
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Template de WhatsApp aprovado pela Meta — único jeito compatível com a
                    política da Meta de mandar marketing em massa fora da janela de 24h de
                    conversa. Sem isso configurado, o disparo automático da Lista de
                    Transmissão falha honestamente em vez de mandar texto livre. */}
                <div className="p-4 rounded-xl bg-[#F9F6F0] border border-[#E5DEC9] space-y-3 text-xs">
                  <h3 className="font-bold text-[#181512]">Template de WhatsApp para Disparo Automático em Massa</h3>
                  <p className="text-[#57534E]">
                    Precisa já existir, aprovado pela Meta, no WhatsApp Business Manager/YCloud. Usado só pela Júlia ao agendar
                    uma campanha automática no canal "Lista de Transmissão WhatsApp" — nunca texto livre nesse disparo.
                  </p>
                  {settings.juliaWhatsappBroadcastTemplate && (
                    <p className="text-emerald-800 bg-emerald-50 rounded px-2 py-1.5">
                      Configurado: "{settings.juliaWhatsappBroadcastTemplate.name}" ({settings.juliaWhatsappBroadcastTemplate.languageCode})
                      {settings.juliaWhatsappBroadcastTemplate.hasImageHeader ? ' · com cabeçalho de imagem' : ''}
                      {settings.juliaWhatsappBroadcastTemplate.bodyVariableName
                        ? ` · variável "{{${settings.juliaWhatsappBroadcastTemplate.bodyVariableName}}}"`
                        : ' · variável posicional "{{1}}"'}
                    </p>
                  )}
                  <div className="flex flex-wrap items-end gap-2">
                    <div>
                      <label className="block text-[#57534E] mb-1">Nome do template aprovado</label>
                      <input
                        type="text"
                        value={whatsappTemplateNameInput}
                        onChange={(e) => setWhatsappTemplateNameInput(e.target.value)}
                        placeholder={settings.juliaWhatsappBroadcastTemplate?.name || 'ex: promocao_castros'}
                        className="rounded border border-[#D6CFC5] px-2 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[#57534E] mb-1">Idioma</label>
                      <input
                        type="text"
                        value={whatsappTemplateLanguageInput}
                        onChange={(e) => setWhatsappTemplateLanguageInput(e.target.value)}
                        className="w-20 rounded border border-[#D6CFC5] px-2 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[#57534E] mb-1">Nome da variável do corpo (se nomeada)</label>
                      <input
                        type="text"
                        value={whatsappTemplateBodyVariableNameInput}
                        onChange={(e) => setWhatsappTemplateBodyVariableNameInput(e.target.value)}
                        placeholder="ex: almofadas (deixe em branco se for {{1}})"
                        className="w-56 rounded border border-[#D6CFC5] px-2 py-1.5 text-xs"
                      />
                    </div>
                    <label className="flex items-center gap-1.5 text-[#57534E] pb-1.5">
                      <input
                        type="checkbox"
                        checked={whatsappTemplateHasImageHeaderInput}
                        onChange={(e) => setWhatsappTemplateHasImageHeaderInput(e.target.checked)}
                      />
                      Tem cabeçalho de imagem
                    </label>
                    <button
                      type="button"
                      onClick={handleSaveWhatsappBroadcastTemplate}
                      disabled={isSavingWhatsappTemplate || !whatsappTemplateNameInput.trim()}
                      className="px-3 py-1.5 rounded bg-[#181512] hover:bg-[#2E2722] disabled:opacity-50 text-white text-[10px] font-semibold"
                    >
                      {isSavingWhatsappTemplate ? 'Salvando...' : 'Salvar Template'}
                    </button>
                  </div>

                  {/* Teste controlado — manda o template real pra UM único telefone escolhido,
                      sem tocar na lista de clientes nem criar campanha de verdade. */}
                  <div className="pt-2 border-t border-[#E5DEC9] space-y-2">
                    <p className="text-[#57534E]">
                      Testar o template num único número antes de disparar pra todos os clientes:
                    </p>
                    <div className="flex flex-wrap items-end gap-2">
                      <div>
                        <label className="block text-[#57534E] mb-1">Telefone de teste (com DDI/DDD)</label>
                        <input
                          type="text"
                          value={testTemplatePhoneInput}
                          onChange={(e) => setTestTemplatePhoneInput(e.target.value)}
                          placeholder="ex: +5591999999999"
                          className="w-48 rounded border border-[#D6CFC5] px-2 py-1.5 text-xs"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleTestWhatsappTemplate}
                        disabled={isTestingWhatsappTemplate || !testTemplatePhoneInput.trim() || !settings.juliaWhatsappBroadcastTemplate}
                        className="px-3 py-1.5 rounded bg-[#9A7138] hover:bg-[#845E2B] disabled:opacity-50 text-white text-[10px] font-semibold"
                      >
                        {isTestingWhatsappTemplate ? 'Enviando...' : 'Enviar Teste'}
                      </button>
                    </div>
                    {testWhatsappTemplateResult && (
                      <p
                        className={
                          testWhatsappTemplateResult.ok
                            ? 'text-emerald-800 bg-emerald-50 rounded px-2 py-1.5'
                            : 'text-red-800 bg-red-50 rounded px-2 py-1.5'
                        }
                      >
                        {testWhatsappTemplateResult.ok
                          ? `Enviado com sucesso (id: ${testWhatsappTemplateResult.externalId || 'não informado'}). Confira no WhatsApp do número de teste.`
                          : `Falha: ${testWhatsappTemplateResult.error}`}
                      </p>
                    )}
                  </div>
                </div>

                <form onSubmit={handleSaveSettings} className="space-y-4 max-w-2xl">
                  <div>
                    <label className="block text-xs font-medium text-[#57534E] mb-1">
                      Nome da Oficina / Estúdio nos Relatórios
                    </label>
                    <input
                      type="text"
                      value={settings.workshopName}
                      onChange={(e) =>
                        setSettings({ ...settings, workshopName: e.target.value })
                      }
                      className="w-full rounded-lg border border-[#D6CFC5] px-3.5 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#57534E] mb-1">
                      Nome Padrão do Responsável Técnico (Opcional)
                    </label>
                    <input
                      type="text"
                      value={settings.responsibleDefaultName}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          responsibleDefaultName: e.target.value,
                        })
                      }
                      placeholder="Deixe em branco para preencher em cada atendimento"
                      className="w-full rounded-lg border border-[#D6CFC5] px-3.5 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#57534E] mb-1">
                      Telefone / WhatsApp de Contato
                    </label>
                    <input
                      type="text"
                      value={settings.phoneWhatsapp}
                      onChange={(e) =>
                        setSettings({ ...settings, phoneWhatsapp: e.target.value })
                      }
                      className="w-full rounded-lg border border-[#D6CFC5] px-3.5 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#57534E] mb-1">
                      Modelo Claude com Suporte Multimodal a Imagens
                    </label>
                    <select
                      value={settings.aiModel}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          aiModel: e.target.value as WorkshopSettings['aiModel'],
                        })
                      }
                      className="w-full rounded-lg border border-[#D6CFC5] bg-white px-3.5 py-2 text-sm"
                    >
                      <option value="claude-sonnet-5">
                        claude-sonnet-5 (Recomendado — Análise técnica multimodal rápida e estruturada)
                      </option>
                      <option value="claude-opus-5-5">
                        claude-opus-5-5 (Maior qualidade de raciocínio, mais lento)
                      </option>
                      <option value="claude-haiku-5-5">
                        claude-haiku-5-5 (Ultra-rápido e leve para alta demanda)
                      </option>
                    </select>
                  </div>

                  <div className="pt-2 border-t border-[#EFECE6]">
                    <h3 className="text-sm font-bold text-[#181512] mb-1">Política de Negociação (aprovada pelo proprietário)</h3>
                    <p className="text-[11px] text-[#6B6257] mb-3">
                      Usada pela Mila para sugerir preço no orçamento itemizado e para travar descontos fora do
                      combinado (exige sua aprovação explícita nesse caso).
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[#57534E] mb-1">Margem padrão (%)</label>
                        <input
                          type="number"
                          value={settings.negotiationPolicy?.defaultMarginPercent ?? ''}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              negotiationPolicy: {
                                ...settings.negotiationPolicy,
                                defaultMarginPercent: e.target.value === '' ? undefined : parseFloat(e.target.value),
                              },
                            })
                          }
                          className="w-full rounded-lg border border-[#D6CFC5] px-3.5 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#57534E] mb-1">Desconto máximo (%)</label>
                        <input
                          type="number"
                          value={settings.negotiationPolicy?.maxDiscountPercent ?? ''}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              negotiationPolicy: {
                                ...settings.negotiationPolicy,
                                maxDiscountPercent: e.target.value === '' ? undefined : parseFloat(e.target.value),
                              },
                            })
                          }
                          className="w-full rounded-lg border border-[#D6CFC5] px-3.5 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#57534E] mb-1">Taxa (%)</label>
                        <input
                          type="number"
                          value={settings.negotiationPolicy?.feePercent ?? ''}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              negotiationPolicy: {
                                ...settings.negotiationPolicy,
                                feePercent: e.target.value === '' ? undefined : parseFloat(e.target.value),
                              },
                            })
                          }
                          className="w-full rounded-lg border border-[#D6CFC5] px-3.5 py-2 text-sm"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      type="submit"
                      disabled={isSaving}
                      className="px-5 py-2.5 rounded-lg bg-[#181512] hover:bg-[#2E2722] text-white text-xs font-semibold"
                    >
                      {isSaving ? 'Salvando...' : 'Salvar Configurações'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSyncModalOpen(true)}
                      className="px-4 py-2.5 rounded-lg border border-[#9A7138] bg-[#FAF6EE] hover:bg-[#F3EFE6] text-[#181512] text-xs font-semibold flex items-center gap-2"
                    >
                      <QrCode className="w-4 h-4 text-[#9A7138]" />
                      Gerenciar Celular, Tablet e Computador (QR Code & Instalação)
                    </button>
                  </div>
                </form>

                <AgentVoiceSettingsPanel />

                <div className="pt-6 border-t border-[#EFECE6] space-y-4">
                  <div>
                    <h2 className="text-lg font-serif-display font-bold text-[#181512]">
                      Identidade Visual dos Agentes
                    </h2>
                    <p className="text-xs text-[#6B6257]">
                      Envie o retrato de cada assistente virtual e a imagem de capa do escritório. Os arquivos ficam salvos no servidor e aparecem nos três aparelhos. Nenhuma foto é gerada automaticamente — enquanto não houver envio, o agente aparece com as iniciais do nome.
                    </p>
                  </div>

                  {(() => {
                    const missingCount = OFFICE_DESKS.filter(
                      (d) => !settings.agentPortraitUpdatedAt?.[d.id]
                    ).length;
                    return missingCount > 0 ? (
                      <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                        {missingCount} de {OFFICE_DESKS.length} agente(s) ainda sem retrato próprio enviado.
                      </p>
                    ) : (
                      <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                        Todos os {OFFICE_DESKS.length} agentes já têm retrato enviado.
                      </p>
                    );
                  })()}

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {OFFICE_DESKS.map((desk) => (
                      <div
                        key={desk.id}
                        className="flex items-center gap-3 p-3 rounded-xl border border-[#E5DEC9] bg-[#FAF8F5]"
                      >
                        <AgentPortrait
                          deskId={desk.id}
                          name={desk.name}
                          portraitUpdatedAt={settings.agentPortraitUpdatedAt?.[desk.id]}
                          size="lg"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-[#181512] truncate">{desk.name}</p>
                          <p className="text-[10px] text-[#6B6257] truncate">{desk.role}</p>
                          <button
                            type="button"
                            onClick={() => setPortraitUploadTarget(desk.id)}
                            className="mt-1 text-[11px] font-medium text-[#845E2B] hover:underline"
                          >
                            {settings.agentPortraitUpdatedAt?.[desk.id]
                              ? 'Substituir foto'
                              : 'Enviar foto'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center gap-3 p-3 rounded-xl border border-[#E5DEC9] bg-[#FAF8F5] max-w-md">
                    <div className="w-20 h-14 rounded-lg overflow-hidden border border-[#D6CFC5] bg-[#181512] flex items-center justify-center shrink-0">
                      {settings.officeCoverImageUpdatedAt ? (
                        <img
                          src={`/api/photos/office-cover-image.jpg?v=${encodeURIComponent(settings.officeCoverImageUpdatedAt)}`}
                          alt="Imagem de capa do escritório"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <ImageIcon className="w-5 h-5 text-[#6B6257]" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-[#181512]">Imagem de Capa do Escritório</p>
                      <p className="text-[10px] text-[#6B6257]">
                        Usada na tela de entrada. Prefira um estofado ou ambiente da própria Castros Interiores.
                      </p>
                      <button
                        type="button"
                        onClick={() => setPortraitUploadTarget('office-cover')}
                        className="mt-1 text-[11px] font-medium text-[#845E2B] hover:underline"
                      >
                        {settings.officeCoverImageUpdatedAt ? 'Substituir imagem' : 'Enviar imagem'}
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            )}
          </>
        )}
      </main>

      {portraitUploadTarget && (
        <PortraitUploadModal
          title={
            portraitUploadTarget === 'office-cover'
              ? 'Imagem de Capa do Escritório'
              : `Retrato de ${OFFICE_DESKS.find((d) => d.id === portraitUploadTarget)?.name || ''}`
          }
          description={
            portraitUploadTarget === 'office-cover'
              ? 'Escolha uma foto de estofado ou ambiente da oficina. Formato largo (banner).'
              : 'Escolha uma foto com o rosto bem enquadrado. Será usada no cartão, na mesa e na conversa deste agente.'
          }
          aspectRatio={portraitUploadTarget === 'office-cover' ? 2.4 : 1}
          outputSize={
            portraitUploadTarget === 'office-cover'
              ? { width: 1200, height: 500 }
              : { width: 480, height: 480 }
          }
          isSaving={isUploadingPortrait}
          onCancel={() => setPortraitUploadTarget(null)}
          onSave={(dataUrl) =>
            portraitUploadTarget === 'office-cover'
              ? handleUploadOfficeCover(dataUrl)
              : handleUploadAgentPortrait(portraitUploadTarget, dataUrl)
          }
        />
      )}

      {/* Corporate Multi-Device Sync & PWA Install Modal */}
      <CorporateSyncModal
        isOpen={syncModalOpen}
        onClose={() => setSyncModalOpen(false)}
        deviceId={deviceId}
        formFactor={deviceFormFactor}
        stationName={stationName}
        onUpdateDeviceIdentity={handleUpdateDeviceIdentity}
        connectedDevices={connectedDevices}
        sseConnected={sseConnected}
        sharedAppUrl={sharedAppUrl}
        activeAttendanceNumber={activeAttendance?.attendanceNumber}
        activeStep={activeAttendance?.currentStep}
        onBroadcastFocusAttendance={handleBroadcastFocusAttendance}
      />

      {/* Ergonomic Mobile & Tablet Bottom Bar (visible on Celular & compact Tablet screens) */}
      <nav
        aria-label="Navegação rápida para Celular e Tablet"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#181512] text-[#F9F6F0] border-t border-[#2E2722] px-2 py-1.5 grid grid-cols-5 gap-1 shadow-lg"
      >
        <button
          type="button"
          onClick={() => setActiveTab('painel')}
          className={`flex flex-col items-center justify-center py-1.5 rounded-lg text-[11px] font-medium min-h-[44px] ${
            activeTab === 'painel' ? 'bg-[#9A7138] text-white' : 'text-[#D6CFC5]'
          }`}
        >
          <Monitor className="w-4 h-4 mb-0.5" />
          <span>Painel</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('atendimentos')}
          className={`flex flex-col items-center justify-center py-1.5 rounded-lg text-[11px] font-medium min-h-[44px] ${
            activeTab === 'atendimentos' ? 'bg-[#9A7138] text-white' : 'text-[#D6CFC5]'
          }`}
        >
          <FolderOpen className="w-4 h-4 mb-0.5" />
          <span>Lista ({attendances.length})</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (activeAttendance) {
              handleUpdateDraftLocal({ ...activeAttendance, currentStep: 2 });
            }
            setActiveTab('painel');
          }}
          className="flex flex-col items-center justify-center py-1.5 rounded-lg text-[11px] font-semibold min-h-[44px] bg-[#26211C] text-[#F9F6F0] border border-[#9A7138]/50"
        >
          <Camera className="w-4 h-4 mb-0.5 text-[#9A7138]" />
          <span>Fotos</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('relatorios')}
          className={`flex flex-col items-center justify-center py-1.5 rounded-lg text-[11px] font-medium min-h-[44px] ${
            activeTab === 'relatorios' ? 'bg-[#9A7138] text-white' : 'text-[#D6CFC5]'
          }`}
        >
          <FileText className="w-4 h-4 mb-0.5" />
          <span>PDF A4</span>
        </button>

        <button
          type="button"
          onClick={() => setSyncModalOpen(true)}
          className="flex flex-col items-center justify-center py-1.5 rounded-lg text-[11px] font-medium min-h-[44px] text-[#D6CFC5] hover:text-white"
        >
          <QrCode className="w-4 h-4 mb-0.5 text-emerald-400" />
          <span>3 Aparelhos</span>
        </button>
      </nav>

      {/* Quiet Footer */}
      <footer className="mt-12 mb-16 lg:mb-0 border-t border-[#E5DEC9] bg-[#FAF8F5] py-5 px-6 text-xs text-[#6B6257]">
        <div className="max-w-[1360px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            Castros Interiores — Sistema Corporativo Integrado (Computador · Tablet · Celular)
          </span>
          <span>
            Sincronização em tempo real · Armazenamento persistente · Relatórios A4
          </span>
        </div>
      </footer>
    </div>
  );
}
