import React, { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { useAllWithdrawalMethods, type WithdrawalMethod, type WithdrawalUserField } from '@/hooks/useWithdrawalMethods';
import AdminSidebar from '@/components/admin/AdminSidebar';
import { useAuth } from '@/contexts/AuthContext';
import { 
  Menu, Save, Loader2, CreditCard, DollarSign, 
  ToggleLeft, ToggleRight, Settings2, Smartphone, Globe, Key, Link, Bitcoin,
  Plus, Trash2, Image, Pencil, Eye, EyeOff, X, Zap, ArrowUpRight
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from '@/components/ui/textarea';
import { useAllManualGateways, type ManualGateway, type ManualGatewayUserField } from '@/hooks/useManualGateways';
import { OptionTagInput } from '@/components/admin/OptionTagInput';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface PaymentSettings {
  nowpaybd_enabled: boolean;
  min_deposit: number;
  max_deposit: number;
  default_method: string;
  icon_url?: string;
  api_key?: string;
  secret_key?: string;
  brand_key?: string;
}

interface NagadSettings {
  enabled: boolean;
  environment: 'sandbox' | 'live';
  min_deposit: number;
  max_deposit: number;
  callback_url: string;
  redirect_url: string;
  nagad_public_key: string;
  icon_url?: string;
}

interface NowPaymentsSettings {
  enabled: boolean;
  min_deposit: number;
  max_deposit: number;
  default_currency: string;
  icon_url?: string;
}

interface BlinkPaySettings {
  enabled: boolean;
  min_deposit: number;
  max_deposit: number;
  default_currency: string;
  default_network: string;
  icon_url?: string;
  api_key?: string;
  secret_key?: string;
}

interface AjkerPaySettings {
  enabled: boolean;
  min_deposit: number;
  max_deposit: number;
  currency: string;
  usd_to_bdt_rate: number;
  icon_url?: string;
  api_key?: string;
  secret_key?: string;
  brand_key?: string;
}

const defaultPaymentSettings: PaymentSettings = {
  nowpaybd_enabled: true,
  min_deposit: 10,
  max_deposit: 10000,
  default_method: 'nowpaybd',
  icon_url: '',
};

const defaultNagadSettings: NagadSettings = {
  enabled: false,
  environment: 'sandbox',
  min_deposit: 100,
  max_deposit: 50000,
  callback_url: '',
  redirect_url: '',
  nagad_public_key: '',
  icon_url: '',
};

const defaultNowPaymentsSettings: NowPaymentsSettings = {
  enabled: false,
  min_deposit: 10,
  max_deposit: 10000,
  default_currency: 'btc',
  icon_url: '',
};

const defaultBlinkPaySettings: BlinkPaySettings = {
  enabled: false,
  min_deposit: 10,
  max_deposit: 10000,
  default_currency: 'USDT',
  default_network: 'tron',
  icon_url: '',
  api_key: '',
  secret_key: '',
};

const defaultAjkerPaySettings: AjkerPaySettings = {
  enabled: false,
  min_deposit: 10,
  max_deposit: 50000,
  currency: 'BDT',
  usd_to_bdt_rate: 128,
  icon_url: '',
  api_key: '',
  secret_key: '',
  brand_key: '',
};

const AdminPaymentSettings: React.FC = () => {
  const { isAuthenticated, isAdmin } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings>(defaultPaymentSettings);
  const [nagadSettings, setNagadSettings] = useState<NagadSettings>(defaultNagadSettings);
  const [nowPaymentsSettings, setNowPaymentsSettings] = useState<NowPaymentsSettings>(defaultNowPaymentsSettings);
  const [blinkPaySettings, setBlinkPaySettings] = useState<BlinkPaySettings>(defaultBlinkPaySettings);
  const [ajkerPaySettings, setAjkerPaySettings] = useState<AjkerPaySettings>(defaultAjkerPaySettings);
  const [manualGateways, setManualGateways] = useState<ManualGateway[]>([]);
  const [editingGateway, setEditingGateway] = useState<ManualGateway | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [gatewayTab, setGatewayTab] = useState<'automatic' | 'manual' | 'withdrawal'>('automatic');
  const [editAutoGateway, setEditAutoGateway] = useState<'nowpaybd' | 'nagad' | 'nowpayments' | 'blinkpay' | 'ajkerpay' | null>(null);
  const [deletedGateways, setDeletedGateways] = useState<Set<string>>(new Set());
  const [withdrawalMethods, setWithdrawalMethods] = useState<WithdrawalMethod[]>([]);
  const [editingWithdrawalMethod, setEditingWithdrawalMethod] = useState<WithdrawalMethod | null>(null);
  const [withdrawalEditDialogOpen, setWithdrawalEditDialogOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data: dbManualGateways } = useAllManualGateways();
  const { data: dbWithdrawalMethods } = useAllWithdrawalMethods();

  // Fetch NowPayBD settings
  const { data: dbPaymentSettings, isLoading: loadingPayment } = useQuery({
    queryKey: ['admin-payment-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('value')
        .eq('key', 'payment_gateway')
        .maybeSingle();

      if (error) throw error;
      
      if (data?.value && typeof data.value === 'object' && !Array.isArray(data.value)) {
        return data.value as unknown as PaymentSettings;
      }
      return null;
    },
  });

  // Fetch Nagad settings
  const { data: dbNagadSettings, isLoading: loadingNagad } = useQuery({
    queryKey: ['admin-nagad-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('value')
        .eq('key', 'nagad_gateway')
        .maybeSingle();

      if (error) throw error;
      
      if (data?.value && typeof data.value === 'object' && !Array.isArray(data.value)) {
        return data.value as unknown as NagadSettings;
      }
      return null;
    },
  });

  // Fetch NOWPayments settings
  const { data: dbNowPaymentsSettings, isLoading: loadingNowPayments } = useQuery({
    queryKey: ['admin-nowpayments-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('value')
        .eq('key', 'nowpayments_gateway')
        .maybeSingle();

      if (error) throw error;
      
      if (data?.value && typeof data.value === 'object' && !Array.isArray(data.value)) {
        return data.value as unknown as NowPaymentsSettings;
      }
      return null;
    },
  });

  // Fetch BlinkPay settings
  const { data: dbBlinkPaySettings, isLoading: loadingBlinkPay } = useQuery({
    queryKey: ['admin-blinkpay-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('value')
        .eq('key', 'muliwalletpay_gateway')
        .maybeSingle();

      if (error) throw error;
      
      if (data?.value && typeof data.value === 'object' && !Array.isArray(data.value)) {
        return data.value as unknown as BlinkPaySettings;
      }
      return null;
    },
  });

  // Fetch AjkerPay settings
  const { data: dbAjkerPaySettings, isLoading: loadingAjkerPay } = useQuery({
    queryKey: ['admin-ajkerpay-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('value')
        .eq('key', 'ajkerpay_gateway')
        .maybeSingle();

      if (error) throw error;
      
      if (data?.value && typeof data.value === 'object' && !Array.isArray(data.value)) {
        return data.value as unknown as AjkerPaySettings;
      }
      return null;
    },
  });

  // Update settings when loaded
  useEffect(() => {
    if (dbPaymentSettings) {
      setPaymentSettings({ ...defaultPaymentSettings, ...dbPaymentSettings });
    }
  }, [dbPaymentSettings]);

  useEffect(() => {
    if (dbNagadSettings) {
      setNagadSettings({ ...defaultNagadSettings, ...dbNagadSettings });
    }
  }, [dbNagadSettings]);

  useEffect(() => {
    if (dbNowPaymentsSettings) {
      setNowPaymentsSettings({ ...defaultNowPaymentsSettings, ...dbNowPaymentsSettings });
    }
  }, [dbNowPaymentsSettings]);

  useEffect(() => {
    if (dbBlinkPaySettings) {
      setBlinkPaySettings({ ...defaultBlinkPaySettings, ...dbBlinkPaySettings });
    }
  }, [dbBlinkPaySettings]);

  useEffect(() => {
    if (dbAjkerPaySettings) {
      setAjkerPaySettings({ ...defaultAjkerPaySettings, ...dbAjkerPaySettings });
    }
  }, [dbAjkerPaySettings]);

  useEffect(() => {
    if (dbManualGateways) {
      setManualGateways(dbManualGateways);
    }
  }, [dbManualGateways]);

  useEffect(() => {
    if (dbWithdrawalMethods) {
      setWithdrawalMethods(dbWithdrawalMethods);
    }
  }, [dbWithdrawalMethods]);

  const shouldSaveNowPayBD = Boolean(dbPaymentSettings) && !deletedGateways.has('nowpaybd');
  const shouldSaveNagad = Boolean(dbNagadSettings) && !deletedGateways.has('nagad');
  const shouldSaveNowPayments = Boolean(dbNowPaymentsSettings) && !deletedGateways.has('nowpayments');
  const shouldSaveBlinkPay = Boolean(dbBlinkPaySettings) && !deletedGateways.has('blinkpay');
  const shouldSaveAjkerPay = Boolean(dbAjkerPaySettings) && !deletedGateways.has('ajkerpay');

  // Save NowPayBD mutation
  const savePaymentMutation = useMutation({
    mutationFn: async (newSettings: PaymentSettings) => {
      const { data: existing } = await supabase
        .from('platform_settings')
        .select('id')
        .eq('key', 'payment_gateway')
        .maybeSingle();

      const jsonValue = JSON.parse(JSON.stringify(newSettings));

      if (existing) {
        const { error } = await supabase
          .from('platform_settings')
          .update({ value: jsonValue, is_public: true, updated_at: new Date().toISOString() })
          .eq('key', 'payment_gateway');
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('platform_settings')
          .insert([{ key: 'payment_gateway', value: jsonValue, is_public: true }]);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-payment-settings'] });
      queryClient.invalidateQueries({ queryKey: ['payment-gateway-settings'] });
    },
    onError: (error) => {
      console.error('Error saving NowPayBD settings:', error);
      toast.error('Failed to save NowPayBD settings');
    },
  });

  // Save Nagad mutation
  const saveNagadMutation = useMutation({
    mutationFn: async (newSettings: NagadSettings) => {
      const { data: existing } = await supabase
        .from('platform_settings')
        .select('id')
        .eq('key', 'nagad_gateway')
        .maybeSingle();

      const jsonValue = JSON.parse(JSON.stringify(newSettings));

      if (existing) {
        const { error } = await supabase
          .from('platform_settings')
          .update({ value: jsonValue, is_public: true, updated_at: new Date().toISOString() })
          .eq('key', 'nagad_gateway');
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('platform_settings')
          .insert([{ key: 'nagad_gateway', value: jsonValue, is_public: true }]);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-nagad-settings'] });
      queryClient.invalidateQueries({ queryKey: ['nagad-gateway-settings'] });
    },
    onError: (error) => {
      console.error('Error saving Nagad settings:', error);
      toast.error('Failed to save Nagad settings');
    },
  });

  // Save NOWPayments mutation
  const saveNowPaymentsMutation = useMutation({
    mutationFn: async (newSettings: NowPaymentsSettings) => {
      const { data: existing } = await supabase
        .from('platform_settings')
        .select('id')
        .eq('key', 'nowpayments_gateway')
        .maybeSingle();

      const jsonValue = JSON.parse(JSON.stringify(newSettings));

      if (existing) {
        const { error } = await supabase
          .from('platform_settings')
          .update({ value: jsonValue, is_public: true, updated_at: new Date().toISOString() })
          .eq('key', 'nowpayments_gateway');
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('platform_settings')
          .insert([{ key: 'nowpayments_gateway', value: jsonValue, is_public: true }]);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-nowpayments-settings'] });
      queryClient.invalidateQueries({ queryKey: ['nowpayments-gateway-settings'] });
    },
    onError: (error) => {
      console.error('Error saving NOWPayments settings:', error);
      toast.error('Failed to save NOWPayments settings');
    },
  });

  // Save BlinkPay mutation
  const saveBlinkPayMutation = useMutation({
    mutationFn: async (newSettings: BlinkPaySettings) => {
      const { data: existing } = await supabase
        .from('platform_settings')
        .select('id')
        .eq('key', 'muliwalletpay_gateway')
        .maybeSingle();

      const jsonValue = JSON.parse(JSON.stringify(newSettings));

      if (existing) {
        const { error } = await supabase
          .from('platform_settings')
          .update({ value: jsonValue, is_public: true, updated_at: new Date().toISOString() })
          .eq('key', 'muliwalletpay_gateway');
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('platform_settings')
          .insert([{ key: 'muliwalletpay_gateway', value: jsonValue, is_public: true }]);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-blinkpay-settings'] });
    },
    onError: (error) => {
      console.error('Error saving BlinkPay settings:', error);
      toast.error('Failed to save BlinkPay settings');
    },
  });

  // Save AjkerPay mutation
  const saveAjkerPayMutation = useMutation({
    mutationFn: async (newSettings: AjkerPaySettings) => {
      const { data: existing } = await supabase
        .from('platform_settings')
        .select('id')
        .eq('key', 'ajkerpay_gateway')
        .maybeSingle();

      const jsonValue = JSON.parse(JSON.stringify(newSettings));

      if (existing) {
        const { error } = await supabase
          .from('platform_settings')
          .update({ value: jsonValue, is_public: true, updated_at: new Date().toISOString() })
          .eq('key', 'ajkerpay_gateway');
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('platform_settings')
          .insert([{ key: 'ajkerpay_gateway', value: jsonValue, is_public: true }]);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-ajkerpay-settings'] });
      queryClient.invalidateQueries({ queryKey: ['ajkerpay-gateway-settings'] });
    },
    onError: (error) => {
      console.error('Error saving AjkerPay settings:', error);
      toast.error('Failed to save AjkerPay settings');
    },
  });

  // Delete gateway mutation
  const deleteGatewayMutation = useMutation({
    mutationFn: async ({ dbKey }: { dbKey: string; uiKey: string }) => {
      const { error } = await supabase
        .from('platform_settings')
        .delete()
        .eq('key', dbKey);
      if (error) throw error;
    },
    onSuccess: (_, { uiKey }) => {
      setDeletedGateways(prev => new Set(prev).add(uiKey));

      if (uiKey === 'nowpaybd') setPaymentSettings(defaultPaymentSettings);
      if (uiKey === 'nagad') setNagadSettings(defaultNagadSettings);
      if (uiKey === 'nowpayments') setNowPaymentsSettings(defaultNowPaymentsSettings);
      if (uiKey === 'blinkpay') setBlinkPaySettings(defaultBlinkPaySettings);
      if (uiKey === 'ajkerpay') setAjkerPaySettings(defaultAjkerPaySettings);
      if (editAutoGateway === uiKey) setEditAutoGateway(null);

      queryClient.invalidateQueries({ queryKey: ['admin-payment-settings'] });
      queryClient.invalidateQueries({ queryKey: ['admin-nagad-settings'] });
      queryClient.invalidateQueries({ queryKey: ['admin-nowpayments-settings'] });
      queryClient.invalidateQueries({ queryKey: ['admin-blinkpay-settings'] });
      queryClient.invalidateQueries({ queryKey: ['admin-ajkerpay-settings'] });
      queryClient.invalidateQueries({ queryKey: ['payment-gateway-settings'] });
      queryClient.invalidateQueries({ queryKey: ['nagad-gateway-settings'] });
      queryClient.invalidateQueries({ queryKey: ['nowpayments-gateway-settings'] });
      queryClient.invalidateQueries({ queryKey: ['blinkpay-gateway-settings'] });
      queryClient.invalidateQueries({ queryKey: ['ajkerpay-gateway-settings'] });
      toast.success('Gateway deleted successfully');
    },
    onError: () => {
      toast.error('Failed to delete gateway');
    },
  });

  const handleDeleteGateway = (gatewayKey: string, gatewayName: string) => {
    if (window.confirm(`Are you sure you want to delete ${gatewayName}? This will remove all its settings.`)) {
      const keyMap: Record<string, string> = {
        nowpaybd: 'payment_gateway',
        nagad: 'nagad_gateway',
        nowpayments: 'nowpayments_gateway',
        blinkpay: 'muliwalletpay_gateway',
        ajkerpay: 'ajkerpay_gateway',
      };

      const dbKey = keyMap[gatewayKey];
      if (!dbKey) return;

      deleteGatewayMutation.mutate({ dbKey, uiKey: gatewayKey });
    }
  };

  // Save manual gateways
  const saveManualGatewaysMutation = useMutation({
    mutationFn: async (gateways: ManualGateway[]) => {
      const { data: existing } = await supabase
        .from('platform_settings')
        .select('id')
        .eq('key', 'manual_gateways')
        .maybeSingle();

      const jsonValue = JSON.parse(JSON.stringify(gateways));

      if (existing) {
        const { error } = await supabase
          .from('platform_settings')
          .update({ value: jsonValue, updated_at: new Date().toISOString() })
          .eq('key', 'manual_gateways');
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('platform_settings')
          .insert([{ key: 'manual_gateways', value: jsonValue }]);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-manual-gateways'] });
      queryClient.invalidateQueries({ queryKey: ['manual-gateways'] });
    },
    onError: (error) => {
      console.error('Error saving manual gateways:', error);
      toast.error('Failed to save manual gateways');
    },
  });

  // Save withdrawal methods
  const saveWithdrawalMethodsMutation = useMutation({
    mutationFn: async (methods: WithdrawalMethod[]) => {
      const { data: existing } = await supabase
        .from('platform_settings')
        .select('id')
        .eq('key', 'withdrawal_methods')
        .maybeSingle();

      const jsonValue = JSON.parse(JSON.stringify(methods));

      if (existing) {
        const { error } = await supabase
          .from('platform_settings')
          .update({ value: jsonValue, updated_at: new Date().toISOString() })
          .eq('key', 'withdrawal_methods');
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('platform_settings')
          .insert([{ key: 'withdrawal_methods', value: jsonValue }]);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-withdrawal-methods'] });
      queryClient.invalidateQueries({ queryKey: ['withdrawal-methods'] });
    },
    onError: (error) => {
      console.error('Error saving withdrawal methods:', error);
      toast.error('Failed to save withdrawal methods');
    },
  });

  if (!isAuthenticated || !isAdmin) {
    return <Navigate to="/admin/login" />;
  }

  const addManualGateway = () => {
    const newGw: ManualGateway = {
      id: crypto.randomUUID(),
      name: '',
      currency: 'USD',
      exchange_rate: 1,
      icon_url: '',
      min_deposit: 10,
      max_deposit: 10000,
      fixed_charge: 0,
      percent_charge: 0,
      wallet_address: '',
      network: 'TRC20',
      instruction: '',
      user_fields: [],
      is_enabled: true,
    };
    setEditingGateway(newGw);
    setEditDialogOpen(true);
  };

  const removeManualGateway = (id: string) => {
    setManualGateways(manualGateways.filter(g => g.id !== id));
  };

  const updateManualGateway = (id: string, field: keyof ManualGateway, value: any) => {
    setManualGateways(manualGateways.map(g => g.id === id ? { ...g, [field]: value } : g));
  };

  const openEditGateway = (gw: ManualGateway) => {
    setEditingGateway({ ...gw });
    setEditDialogOpen(true);
  };

  const saveEditingGateway = () => {
    if (!editingGateway) return;
    if (!editingGateway.name.trim()) {
      toast.error('Gateway name is required');
      return;
    }
    const exists = manualGateways.find(g => g.id === editingGateway.id);
    if (exists) {
      setManualGateways(manualGateways.map(g => g.id === editingGateway.id ? editingGateway : g));
    } else {
      setManualGateways([...manualGateways, editingGateway]);
    }
    setEditDialogOpen(false);
    setEditingGateway(null);
  };

  const toggleGatewayEnabled = (id: string) => {
    setManualGateways(manualGateways.map(g => g.id === id ? { ...g, is_enabled: !g.is_enabled } : g));
  };

  const addGatewayUserField = () => {
    if (!editingGateway) return;
    const newField: ManualGatewayUserField = {
      id: crypto.randomUUID(),
      label: '',
      type: 'text',
      required: true,
    };
    setEditingGateway({
      ...editingGateway,
      user_fields: [...(editingGateway.user_fields || []), newField],
    });
  };

  const removeGatewayUserField = (fieldId: string) => {
    if (!editingGateway) return;
    setEditingGateway({
      ...editingGateway,
      user_fields: (editingGateway.user_fields || []).filter(f => f.id !== fieldId),
    });
  };

  const updateGatewayUserField = (fieldId: string, updates: Partial<ManualGatewayUserField>) => {
    if (!editingGateway) return;
    setEditingGateway({
      ...editingGateway,
      user_fields: (editingGateway.user_fields || []).map(f => f.id === fieldId ? { ...f, ...updates } : f),
    });
  };

  // Withdrawal method helpers
  const addWithdrawalMethod = () => {
    const newMethod: WithdrawalMethod = {
      id: crypto.randomUUID(),
      name: '',
      currency: 'USD',
      icon_url: '',
      min_amount: 10,
      max_amount: 10000,
      fixed_charge: 0,
      percent_charge: 0,
      instruction: '',
      user_fields: [],
      is_enabled: true,
    };
    setEditingWithdrawalMethod(newMethod);
    setWithdrawalEditDialogOpen(true);
  };

  const openEditWithdrawalMethod = (method: WithdrawalMethod) => {
    setEditingWithdrawalMethod(JSON.parse(JSON.stringify(method)));
    setWithdrawalEditDialogOpen(true);
  };

  const removeWithdrawalMethod = (id: string) => {
    setWithdrawalMethods(withdrawalMethods.filter(m => m.id !== id));
  };

  const toggleWithdrawalMethodEnabled = (id: string) => {
    setWithdrawalMethods(withdrawalMethods.map(m => m.id === id ? { ...m, is_enabled: !m.is_enabled } : m));
  };

  const addUserField = () => {
    if (!editingWithdrawalMethod) return;
    const newField: WithdrawalUserField = {
      id: crypto.randomUUID(),
      label: '',
      type: 'text',
      required: true,
    };
    setEditingWithdrawalMethod({
      ...editingWithdrawalMethod,
      user_fields: [...editingWithdrawalMethod.user_fields, newField],
    });
  };

  const removeUserField = (fieldId: string) => {
    if (!editingWithdrawalMethod) return;
    setEditingWithdrawalMethod({
      ...editingWithdrawalMethod,
      user_fields: editingWithdrawalMethod.user_fields.filter(f => f.id !== fieldId),
    });
  };

  const updateUserField = (fieldId: string, updates: Partial<WithdrawalUserField>) => {
    if (!editingWithdrawalMethod) return;
    setEditingWithdrawalMethod({
      ...editingWithdrawalMethod,
      user_fields: editingWithdrawalMethod.user_fields.map(f => f.id === fieldId ? { ...f, ...updates } : f),
    });
  };

  const saveWithdrawalMethod = () => {
    if (!editingWithdrawalMethod) return;
    if (!editingWithdrawalMethod.name.trim()) {
      toast.error('Method name is required');
      return;
    }
    const exists = withdrawalMethods.find(m => m.id === editingWithdrawalMethod.id);
    if (exists) {
      setWithdrawalMethods(withdrawalMethods.map(m => m.id === editingWithdrawalMethod.id ? editingWithdrawalMethod : m));
    } else {
      setWithdrawalMethods([...withdrawalMethods, editingWithdrawalMethod]);
    }
    setWithdrawalEditDialogOpen(false);
    setEditingWithdrawalMethod(null);
  };

  const handleSaveAll = async () => {
    if (shouldSaveNowPayBD && paymentSettings.min_deposit <= 0) {
      toast.error('NowPayBD minimum deposit must be greater than 0');
      return;
    }
    if (shouldSaveNowPayBD && paymentSettings.max_deposit <= paymentSettings.min_deposit) {
      toast.error('NowPayBD maximum deposit must be greater than minimum');
      return;
    }
    if (shouldSaveNagad && nagadSettings.min_deposit <= 0) {
      toast.error('Nagad minimum deposit must be greater than 0');
      return;
    }
    if (shouldSaveNagad && nagadSettings.max_deposit <= nagadSettings.min_deposit) {
      toast.error('Nagad maximum deposit must be greater than minimum');
      return;
    }
    if (shouldSaveNowPayments && nowPaymentsSettings.min_deposit <= 0) {
      toast.error('NOWPayments minimum deposit must be greater than 0');
      return;
    }
    if (shouldSaveNowPayments && nowPaymentsSettings.max_deposit <= nowPaymentsSettings.min_deposit) {
      toast.error('NOWPayments maximum deposit must be greater than minimum');
      return;
    }

    try {
      const saveTasks: Promise<unknown>[] = [
        saveManualGatewaysMutation.mutateAsync(manualGateways),
        saveWithdrawalMethodsMutation.mutateAsync(withdrawalMethods),
      ];

      if (shouldSaveNowPayBD) saveTasks.push(savePaymentMutation.mutateAsync(paymentSettings));
      if (shouldSaveNagad) saveTasks.push(saveNagadMutation.mutateAsync(nagadSettings));
      if (shouldSaveNowPayments) saveTasks.push(saveNowPaymentsMutation.mutateAsync(nowPaymentsSettings));
      if (shouldSaveBlinkPay) saveTasks.push(saveBlinkPayMutation.mutateAsync(blinkPaySettings));
      if (shouldSaveAjkerPay) saveTasks.push(saveAjkerPayMutation.mutateAsync(ajkerPaySettings));

      await Promise.all(saveTasks);
      toast.success('Payment settings saved successfully');
    } catch {
      // Error handled in mutation
    }
  };

  const isLoading = loadingPayment || loadingNagad || loadingNowPayments || loadingBlinkPay || loadingAjkerPay;
  const isSaving = savePaymentMutation.isPending || saveNagadMutation.isPending || saveNowPaymentsMutation.isPending || saveBlinkPayMutation.isPending || saveAjkerPayMutation.isPending || saveManualGatewaysMutation.isPending || saveWithdrawalMethodsMutation.isPending;

  return (
    <div className="min-h-screen admin-layout">
      <AdminSidebar 
        collapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
      />
      
      <div className={`transition-all duration-300 pt-16 lg:pt-0 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <header className="hidden lg:flex h-16 admin-header items-center justify-between px-6">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => setSidebarCollapsed(!sidebarCollapsed)} className="lg:hidden">
              <Menu className="w-5 h-5" />
            </Button>
            <div className="flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-admin-primary" />
              <h1 className="text-xl font-bold admin-gradient-text">Payment Gateway Settings</h1>
            </div>
          </div>
          <Button 
            className="gap-2 admin-primary-btn" 
            onClick={handleSaveAll}
            disabled={isSaving}
          >
            {isSaving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            Save All Changes
          </Button>
        </header>
        
        <main className="p-4 lg:p-6 pb-24 sm:pb-6 space-y-6 max-w-4xl">
          {/* Mobile Header */}
          <div className="lg:hidden flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-primary" />
              <h1 className="text-xl font-bold text-foreground">Payment Settings</h1>
            </div>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : (
            <>
              {/* Payment Gateways Tab Switcher */}
              <div className="glass-card p-6">
                <div className="flex items-center gap-3 mb-4">
                  <CreditCard className="w-5 h-5 text-primary" />
                  <h2 className="text-lg font-semibold text-foreground">Payment Gateways</h2>
                </div>
                <div className="flex rounded-lg border border-border/50 overflow-hidden">
                  <button
                    onClick={() => setGatewayTab('automatic')}
                    className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-medium transition-all ${
                      gatewayTab === 'automatic'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-secondary/30 text-muted-foreground hover:text-foreground hover:bg-secondary/50'
                    }`}
                  >
                    <Globe className="w-4 h-4" />
                    Automatic Gateways
                  </button>
                  <button
                    onClick={() => setGatewayTab('manual')}
                    className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-medium transition-all ${
                      gatewayTab === 'manual'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-secondary/30 text-muted-foreground hover:text-foreground hover:bg-secondary/50'
                    }`}
                  >
                    <Image className="w-4 h-4" />
                    Manual Gateways
                  </button>
                  <button
                    onClick={() => setGatewayTab('withdrawal')}
                    className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-medium transition-all ${
                      gatewayTab === 'withdrawal'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-secondary/30 text-muted-foreground hover:text-foreground hover:bg-secondary/50'
                    }`}
                  >
                    <ArrowUpRight className="w-4 h-4" />
                    Withdrawal Methods
                  </button>
                </div>
              </div>

              {gatewayTab === 'automatic' && (
              <>
              {/* Automatic Gateways - Table Style */}
              <div className="glass-card p-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                    <Globe className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-foreground">Automatic Gateways</h2>
                    <p className="text-sm text-muted-foreground">Manage integrated payment gateways</p>
                  </div>
                </div>

                {/* Mobile Card View */}
                <div className="sm:hidden space-y-3">
                  {[
                    { key: 'nowpaybd' as const, name: 'NowPayBD', desc: 'Mobile Payment Gateway', icon: <CreditCard className="w-4 h-4 text-primary" />, iconBg: 'bg-primary/10', iconUrl: paymentSettings.icon_url, enabled: paymentSettings.nowpaybd_enabled, limits: `$${paymentSettings.min_deposit} - $${paymentSettings.max_deposit}`, onToggle: () => setPaymentSettings({ ...paymentSettings, nowpaybd_enabled: !paymentSettings.nowpaybd_enabled }) },
                    { key: 'nagad' as const, name: 'Nagad', desc: 'Mobile Wallet (BDT)', icon: <Smartphone className="w-4 h-4 text-orange-500" />, iconBg: 'bg-orange-500/10', iconUrl: nagadSettings.icon_url, enabled: nagadSettings.enabled, limits: `৳${nagadSettings.min_deposit} - ৳${nagadSettings.max_deposit}`, onToggle: () => setNagadSettings({ ...nagadSettings, enabled: !nagadSettings.enabled }) },
                    { key: 'nowpayments' as const, name: 'NOWPayments', desc: 'Crypto Gateway', icon: <Bitcoin className="w-4 h-4 text-amber-500" />, iconBg: 'bg-amber-500/10', iconUrl: nowPaymentsSettings.icon_url, enabled: nowPaymentsSettings.enabled, limits: `$${nowPaymentsSettings.min_deposit} - $${nowPaymentsSettings.max_deposit}`, onToggle: () => setNowPaymentsSettings({ ...nowPaymentsSettings, enabled: !nowPaymentsSettings.enabled }) },
                    { key: 'blinkpay' as const, name: 'BlinkPay', desc: 'Crypto Gateway', icon: <Zap className="w-4 h-4 text-violet-500" />, iconBg: 'bg-violet-500/10', iconUrl: blinkPaySettings.icon_url, enabled: blinkPaySettings.enabled, limits: `$${blinkPaySettings.min_deposit} - $${blinkPaySettings.max_deposit}`, onToggle: () => setBlinkPaySettings({ ...blinkPaySettings, enabled: !blinkPaySettings.enabled }) },
                    { key: 'ajkerpay' as const, name: 'AjkerPay', desc: 'BDT Payment Gateway', icon: <CreditCard className="w-4 h-4 text-teal-500" />, iconBg: 'bg-teal-500/10', iconUrl: ajkerPaySettings.icon_url, enabled: ajkerPaySettings.enabled, limits: `$${ajkerPaySettings.min_deposit} - $${ajkerPaySettings.max_deposit} (Rate: ৳${ajkerPaySettings.usd_to_bdt_rate}/USD)`, onToggle: () => setAjkerPaySettings({ ...ajkerPaySettings, enabled: !ajkerPaySettings.enabled }) },
                  ].filter((gw) => !deletedGateways.has(gw.key) && (
                    (gw.key === 'nowpaybd' && dbPaymentSettings) ||
                    (gw.key === 'nagad' && dbNagadSettings) ||
                    (gw.key === 'nowpayments' && dbNowPaymentsSettings) ||
                    (gw.key === 'blinkpay' && dbBlinkPaySettings) ||
                    (gw.key === 'ajkerpay' && dbAjkerPaySettings)
                  )).map((gw) => (
                    <div key={gw.key} className="p-4 rounded-xl bg-card border border-border/50 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-lg ${gw.iconBg} flex items-center justify-center overflow-hidden`}>
                            {gw.iconUrl ? (
                              <img src={gw.iconUrl} alt={gw.name} className="w-7 h-7 rounded object-contain" />
                            ) : (
                              gw.icon
                            )}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-foreground">{gw.name}</p>
                            <p className="text-[11px] text-muted-foreground">{gw.desc}</p>
                          </div>
                        </div>
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                          gw.enabled
                            ? 'bg-success/10 text-success border-success/30'
                            : 'bg-warning/10 text-warning border-warning/30'
                        }`}>
                          {gw.enabled ? 'Enabled' : 'Disabled'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-muted-foreground">Limits: {gw.limits}</p>
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm" className="h-8 gap-1 text-xs" onClick={() => setEditAutoGateway(gw.key)}>
                            <Pencil className="w-3 h-3" /> Edit
                          </Button>
                          <Button
                            variant="outline" size="sm"
                            className={`h-8 w-8 p-0 ${gw.enabled ? 'text-warning border-warning/30' : 'text-success border-success/30'}`}
                            onClick={gw.onToggle}
                          >
                            {gw.enabled ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                          </Button>
                          <Button
                            variant="outline" size="sm"
                            className="h-8 w-8 p-0 text-destructive border-destructive/30 hover:bg-destructive/10"
                            onClick={() => handleDeleteGateway(gw.key, gw.name)}
                            disabled={deleteGatewayMutation.isPending}
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Table View */}
                <div className="hidden sm:block rounded-xl border border-border/50 overflow-hidden">
                  {/* Table Header */}
                  <div className="grid grid-cols-[1fr_120px_120px_auto] items-center gap-2 px-4 py-3 bg-primary/10 text-xs font-bold text-primary uppercase tracking-wider">
                    <span>Gateway</span>
                    <span className="text-center">Limits</span>
                    <span className="text-center">Status</span>
                    <span className="text-right">Action</span>
                  </div>

                  {/* NowPayBD Row */}
                  {!deletedGateways.has('nowpaybd') && dbPaymentSettings && (
                  <div className="grid grid-cols-[1fr_120px_120px_auto] items-center gap-2 px-4 py-3 border-t border-border/30 hover:bg-muted/20 transition-colors">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0 overflow-hidden">
                        {paymentSettings.icon_url ? (
                          <img src={paymentSettings.icon_url} alt="NowPayBD" className="w-7 h-7 rounded object-contain" />
                        ) : (
                          <CreditCard className="w-4 h-4 text-primary" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">NowPayBD</p>
                        <p className="text-[10px] text-muted-foreground">Mobile Payment Gateway</p>
                      </div>
                    </div>
                    <div className="text-center">
                      <p className="text-[10px] text-muted-foreground">${paymentSettings.min_deposit} - ${paymentSettings.max_deposit}</p>
                    </div>
                    <div className="flex justify-center">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                        paymentSettings.nowpaybd_enabled
                          ? 'bg-success/10 text-success border-success/30'
                          : 'bg-warning/10 text-warning border-warning/30'
                      }`}>
                        {paymentSettings.nowpaybd_enabled ? 'Enabled' : 'Disabled'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 justify-end">
                      <Button variant="outline" size="sm" className="h-8 gap-1 text-xs" onClick={() => setEditAutoGateway('nowpaybd')}>
                        <Pencil className="w-3 h-3" /> Edit
                      </Button>
                      <Button
                        variant="outline" size="sm"
                        className={`h-8 gap-1 text-xs ${paymentSettings.nowpaybd_enabled ? 'text-warning border-warning/30 hover:bg-warning/10' : 'text-success border-success/30 hover:bg-success/10'}`}
                        onClick={() => setPaymentSettings({ ...paymentSettings, nowpaybd_enabled: !paymentSettings.nowpaybd_enabled })}
                      >
                        {paymentSettings.nowpaybd_enabled ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                      </Button>
                      <Button
                        variant="outline" size="sm"
                        className="h-8 w-8 p-0 text-destructive border-destructive/30 hover:bg-destructive/10"
                        onClick={() => handleDeleteGateway('nowpaybd', 'NowPayBD')}
                        disabled={deleteGatewayMutation.isPending}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                  )}

                  {/* Nagad Row */}
                  {!deletedGateways.has('nagad') && dbNagadSettings && (
                  <div className="grid grid-cols-[1fr_120px_120px_auto] items-center gap-2 px-4 py-3 border-t border-border/30 hover:bg-muted/20 transition-colors">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-orange-500/10 flex items-center justify-center flex-shrink-0 overflow-hidden">
                        {nagadSettings.icon_url ? (
                          <img src={nagadSettings.icon_url} alt="Nagad" className="w-7 h-7 rounded object-contain" />
                        ) : (
                          <Smartphone className="w-4 h-4 text-orange-500" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">Nagad</p>
                        <p className="text-[10px] text-muted-foreground">Mobile Wallet (BDT)</p>
                      </div>
                    </div>
                    <div className="text-center">
                      <p className="text-[10px] text-muted-foreground">৳{nagadSettings.min_deposit} - ৳{nagadSettings.max_deposit}</p>
                    </div>
                    <div className="flex justify-center">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                        nagadSettings.enabled
                          ? 'bg-success/10 text-success border-success/30'
                          : 'bg-warning/10 text-warning border-warning/30'
                      }`}>
                        {nagadSettings.enabled ? 'Enabled' : 'Disabled'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 justify-end">
                      <Button variant="outline" size="sm" className="h-8 gap-1 text-xs" onClick={() => setEditAutoGateway('nagad')}>
                        <Pencil className="w-3 h-3" /> Edit
                      </Button>
                      <Button
                        variant="outline" size="sm"
                        className={`h-8 gap-1 text-xs ${nagadSettings.enabled ? 'text-warning border-warning/30 hover:bg-warning/10' : 'text-success border-success/30 hover:bg-success/10'}`}
                        onClick={() => setNagadSettings({ ...nagadSettings, enabled: !nagadSettings.enabled })}
                      >
                        {nagadSettings.enabled ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                      </Button>
                      <Button
                        variant="outline" size="sm"
                        className="h-8 w-8 p-0 text-destructive border-destructive/30 hover:bg-destructive/10"
                        onClick={() => handleDeleteGateway('nagad', 'Nagad')}
                        disabled={deleteGatewayMutation.isPending}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                  )}

                  {/* NOWPayments Row */}
                  {!deletedGateways.has('nowpayments') && dbNowPaymentsSettings && (
                  <div className="grid grid-cols-[1fr_120px_120px_auto] items-center gap-2 px-4 py-3 border-t border-border/30 hover:bg-muted/20 transition-colors">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center flex-shrink-0 overflow-hidden">
                        {nowPaymentsSettings.icon_url ? (
                          <img src={nowPaymentsSettings.icon_url} alt="NOWPayments" className="w-7 h-7 rounded object-contain" />
                        ) : (
                          <Bitcoin className="w-4 h-4 text-amber-500" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">NOWPayments</p>
                        <p className="text-[10px] text-muted-foreground">Crypto Gateway</p>
                      </div>
                    </div>
                    <div className="text-center">
                      <p className="text-[10px] text-muted-foreground">${nowPaymentsSettings.min_deposit} - ${nowPaymentsSettings.max_deposit}</p>
                    </div>
                    <div className="flex justify-center">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                        nowPaymentsSettings.enabled
                          ? 'bg-success/10 text-success border-success/30'
                          : 'bg-warning/10 text-warning border-warning/30'
                      }`}>
                        {nowPaymentsSettings.enabled ? 'Enabled' : 'Disabled'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 justify-end">
                      <Button variant="outline" size="sm" className="h-8 gap-1 text-xs" onClick={() => setEditAutoGateway('nowpayments')}>
                        <Pencil className="w-3 h-3" /> Edit
                      </Button>
                      <Button
                        variant="outline" size="sm"
                        className={`h-8 gap-1 text-xs ${nowPaymentsSettings.enabled ? 'text-warning border-warning/30 hover:bg-warning/10' : 'text-success border-success/30 hover:bg-success/10'}`}
                        onClick={() => setNowPaymentsSettings({ ...nowPaymentsSettings, enabled: !nowPaymentsSettings.enabled })}
                      >
                        {nowPaymentsSettings.enabled ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                      </Button>
                      <Button
                        variant="outline" size="sm"
                        className="h-8 w-8 p-0 text-destructive border-destructive/30 hover:bg-destructive/10"
                        onClick={() => handleDeleteGateway('nowpayments', 'NOWPayments')}
                        disabled={deleteGatewayMutation.isPending}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                  )}

                  {/* BlinkPay Row */}
                  {!deletedGateways.has('blinkpay') && dbBlinkPaySettings && (
                  <div className="grid grid-cols-[1fr_120px_120px_auto] items-center gap-2 px-4 py-3 border-t border-border/30 hover:bg-muted/20 transition-colors">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-violet-500/10 flex items-center justify-center flex-shrink-0 overflow-hidden">
                        {blinkPaySettings.icon_url ? (
                          <img src={blinkPaySettings.icon_url} alt="BlinkPay" className="w-7 h-7 rounded object-contain" />
                        ) : (
                          <Zap className="w-4 h-4 text-violet-500" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">BlinkPay</p>
                        <p className="text-[10px] text-muted-foreground">Crypto Gateway</p>
                      </div>
                    </div>
                    <div className="text-center">
                      <p className="text-[10px] text-muted-foreground">${blinkPaySettings.min_deposit} - ${blinkPaySettings.max_deposit}</p>
                    </div>
                    <div className="flex justify-center">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                        blinkPaySettings.enabled
                          ? 'bg-success/10 text-success border-success/30'
                          : 'bg-warning/10 text-warning border-warning/30'
                      }`}>
                        {blinkPaySettings.enabled ? 'Enabled' : 'Disabled'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 justify-end">
                      <Button variant="outline" size="sm" className="h-8 gap-1 text-xs" onClick={() => setEditAutoGateway('blinkpay')}>
                        <Pencil className="w-3 h-3" /> Edit
                      </Button>
                      <Button
                        variant="outline" size="sm"
                        className={`h-8 gap-1 text-xs ${blinkPaySettings.enabled ? 'text-warning border-warning/30 hover:bg-warning/10' : 'text-success border-success/30 hover:bg-success/10'}`}
                        onClick={() => setBlinkPaySettings({ ...blinkPaySettings, enabled: !blinkPaySettings.enabled })}
                      >
                        {blinkPaySettings.enabled ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                      </Button>
                      <Button
                        variant="outline" size="sm"
                        className="h-8 w-8 p-0 text-destructive border-destructive/30 hover:bg-destructive/10"
                        onClick={() => handleDeleteGateway('blinkpay', 'BlinkPay')}
                        disabled={deleteGatewayMutation.isPending}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                  )}

                  {/* AjkerPay Row */}
                  {!deletedGateways.has('ajkerpay') && dbAjkerPaySettings && (
                  <div className="grid grid-cols-[1fr_120px_120px_auto] items-center gap-2 px-4 py-3 border-t border-border/30 hover:bg-muted/20 transition-colors">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-teal-500/10 flex items-center justify-center flex-shrink-0 overflow-hidden">
                        {ajkerPaySettings.icon_url ? (
                          <img src={ajkerPaySettings.icon_url} alt="AjkerPay" className="w-7 h-7 rounded object-contain" />
                        ) : (
                          <CreditCard className="w-4 h-4 text-teal-500" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">AjkerPay</p>
                        <p className="text-[10px] text-muted-foreground">BDT Payment Gateway</p>
                      </div>
                    </div>
                    <div className="text-center">
                      <p className="text-[10px] text-muted-foreground">${ajkerPaySettings.min_deposit} - ${ajkerPaySettings.max_deposit} (৳{ajkerPaySettings.usd_to_bdt_rate}/USD)</p>
                    </div>
                    <div className="flex justify-center">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                        ajkerPaySettings.enabled
                          ? 'bg-success/10 text-success border-success/30'
                          : 'bg-warning/10 text-warning border-warning/30'
                      }`}>
                        {ajkerPaySettings.enabled ? 'Enabled' : 'Disabled'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 justify-end">
                      <Button variant="outline" size="sm" className="h-8 gap-1 text-xs" onClick={() => setEditAutoGateway('ajkerpay')}>
                        <Pencil className="w-3 h-3" /> Edit
                      </Button>
                      <Button
                        variant="outline" size="sm"
                        className={`h-8 gap-1 text-xs ${ajkerPaySettings.enabled ? 'text-warning border-warning/30 hover:bg-warning/10' : 'text-success border-success/30 hover:bg-success/10'}`}
                        onClick={() => setAjkerPaySettings({ ...ajkerPaySettings, enabled: !ajkerPaySettings.enabled })}
                      >
                        {ajkerPaySettings.enabled ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                      </Button>
                      <Button
                        variant="outline" size="sm"
                        className="h-8 w-8 p-0 text-destructive border-destructive/30 hover:bg-destructive/10"
                        onClick={() => handleDeleteGateway('ajkerpay', 'AjkerPay')}
                        disabled={deleteGatewayMutation.isPending}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                  )}
                </div>
              </div>

              {/* Auto Gateway Edit Dialog */}
              <Dialog open={editAutoGateway !== null} onOpenChange={(open) => !open && setEditAutoGateway(null)}>
                <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>
                      {editAutoGateway === 'nowpaybd' && 'Edit NowPayBD Settings'}
                      {editAutoGateway === 'nagad' && 'Edit Nagad Settings'}
                      {editAutoGateway === 'nowpayments' && 'Edit NOWPayments Settings'}
                      {editAutoGateway === 'blinkpay' && 'Edit BlinkPay Settings'}
                      {editAutoGateway === 'ajkerpay' && 'Edit AjkerPay Settings'}
                    </DialogTitle>
                  </DialogHeader>

                  {/* NowPayBD Edit Form */}
                  {editAutoGateway === 'nowpaybd' && (
                    <div className="space-y-4 pt-2">
                      <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                        <span className="text-sm font-medium">Enable NowPayBD</span>
                        <Switch checked={paymentSettings.nowpaybd_enabled} onCheckedChange={(v) => setPaymentSettings({ ...paymentSettings, nowpaybd_enabled: v })} />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-2">
                          <Label>Min Deposit (USD)</Label>
                          <Input type="number" value={paymentSettings.min_deposit} onChange={(e) => setPaymentSettings({ ...paymentSettings, min_deposit: parseInt(e.target.value) || 0 })} className="bg-secondary/50 border-border/50" />
                        </div>
                        <div className="space-y-2">
                          <Label>Max Deposit (USD)</Label>
                          <Input type="number" value={paymentSettings.max_deposit} onChange={(e) => setPaymentSettings({ ...paymentSettings, max_deposit: parseInt(e.target.value) || 0 })} className="bg-secondary/50 border-border/50" />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label>Gateway Icon URL</Label>
                        <div className="flex gap-2 items-center">
                          {paymentSettings.icon_url && (
                            <img src={paymentSettings.icon_url} alt="icon" className="w-8 h-8 rounded-lg object-contain bg-muted/30 border border-border/30" />
                          )}
                          <Input 
                            value={paymentSettings.icon_url || ''} 
                            onChange={(e) => setPaymentSettings({ ...paymentSettings, icon_url: e.target.value })} 
                            placeholder="https://example.com/icon.png" 
                            className="bg-secondary/50 border-border/50 flex-1" 
                          />
                        </div>
                        <p className="text-[10px] text-muted-foreground">Paste an image URL for the gateway icon (PNG, SVG recommended)</p>
                      </div>
                      <div className="space-y-2">
                        <Label className="flex items-center gap-1.5"><Key className="w-3.5 h-3.5" /> API Key</Label>
                        <Input 
                          type="password"
                          value={paymentSettings.api_key || ''} 
                          onChange={(e) => setPaymentSettings({ ...paymentSettings, api_key: e.target.value })} 
                          placeholder="Enter NowPayBD API Key" 
                          className="bg-secondary/50 border-border/50 font-mono text-xs" 
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="flex items-center gap-1.5"><Key className="w-3.5 h-3.5" /> Secret Key</Label>
                        <Input 
                          type="password"
                          value={paymentSettings.secret_key || ''} 
                          onChange={(e) => setPaymentSettings({ ...paymentSettings, secret_key: e.target.value })} 
                          placeholder="Enter NowPayBD Secret Key" 
                          className="bg-secondary/50 border-border/50 font-mono text-xs" 
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="flex items-center gap-1.5"><Key className="w-3.5 h-3.5" /> Brand Key</Label>
                        <Input 
                          type="password"
                          value={paymentSettings.brand_key || ''} 
                          onChange={(e) => setPaymentSettings({ ...paymentSettings, brand_key: e.target.value })} 
                          placeholder="Enter NowPayBD Brand Key" 
                          className="bg-secondary/50 border-border/50 font-mono text-xs" 
                        />
                      </div>
                      <p className="text-[10px] text-muted-foreground">Get your API Keys from the <a href="https://pay.nowpaybd.com" target="_blank" rel="noopener noreferrer" className="text-primary underline">NowPayBD Dashboard</a>. Keys set here override environment variables.</p>
                      <div className={`p-3 rounded-lg ${paymentSettings.api_key && paymentSettings.secret_key && paymentSettings.brand_key ? 'bg-success/10 border border-success/20' : 'bg-amber-500/10 border border-amber-500/20'}`}>
                        <p className={`text-xs font-medium ${paymentSettings.api_key && paymentSettings.secret_key && paymentSettings.brand_key ? 'text-success' : 'text-amber-500'}`}>
                          {paymentSettings.api_key && paymentSettings.secret_key && paymentSettings.brand_key ? '✓ API keys configured' : '⚠ Set API keys above or via environment variables'}
                        </p>
                      </div>
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" onClick={() => setEditAutoGateway(null)}>Close</Button>
                      </div>
                    </div>
                  )}

                  {/* Nagad Edit Form */}
                  {editAutoGateway === 'nagad' && (
                    <div className="space-y-4 pt-2">
                      <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                        <span className="text-sm font-medium">Enable Nagad</span>
                        <Switch checked={nagadSettings.enabled} onCheckedChange={(v) => setNagadSettings({ ...nagadSettings, enabled: v })} />
                      </div>
                      <div className="space-y-2">
                        <Label>Environment</Label>
                        <Select value={nagadSettings.environment} onValueChange={(v: 'sandbox' | 'live') => setNagadSettings({ ...nagadSettings, environment: v })}>
                          <SelectTrigger className="bg-secondary/50 border-border/50"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="sandbox">Sandbox (Testing)</SelectItem>
                            <SelectItem value="live">Live (Production)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-2">
                          <Label>Min Deposit (BDT)</Label>
                          <Input type="number" value={nagadSettings.min_deposit} onChange={(e) => setNagadSettings({ ...nagadSettings, min_deposit: parseInt(e.target.value) || 0 })} className="bg-secondary/50 border-border/50" />
                        </div>
                        <div className="space-y-2">
                          <Label>Max Deposit (BDT)</Label>
                          <Input type="number" value={nagadSettings.max_deposit} onChange={(e) => setNagadSettings({ ...nagadSettings, max_deposit: parseInt(e.target.value) || 0 })} className="bg-secondary/50 border-border/50" />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label>Callback URL</Label>
                        <Input value={nagadSettings.callback_url} onChange={(e) => setNagadSettings({ ...nagadSettings, callback_url: e.target.value })} placeholder="Leave empty for default" className="bg-secondary/50 border-border/50" />
                      </div>
                      <div className="space-y-2">
                        <Label>Redirect URL</Label>
                        <Input value={nagadSettings.redirect_url} onChange={(e) => setNagadSettings({ ...nagadSettings, redirect_url: e.target.value })} placeholder="Leave empty for default" className="bg-secondary/50 border-border/50" />
                      </div>
                      <div className="space-y-2">
                        <Label>Nagad Public Key</Label>
                        <Textarea value={nagadSettings.nagad_public_key} onChange={(e) => setNagadSettings({ ...nagadSettings, nagad_public_key: e.target.value })} className="bg-secondary/50 border-border/50 font-mono text-xs" rows={3} placeholder="Optional" />
                      </div>
                      <div className="space-y-2">
                        <Label>Gateway Icon URL</Label>
                        <div className="flex gap-2 items-center">
                          {nagadSettings.icon_url && (
                            <img src={nagadSettings.icon_url} alt="icon" className="w-8 h-8 rounded-lg object-contain bg-muted/30 border border-border/30" />
                          )}
                          <Input 
                            value={nagadSettings.icon_url || ''} 
                            onChange={(e) => setNagadSettings({ ...nagadSettings, icon_url: e.target.value })} 
                            placeholder="https://example.com/icon.png" 
                            className="bg-secondary/50 border-border/50 flex-1" 
                          />
                        </div>
                        <p className="text-[10px] text-muted-foreground">Paste an image URL for the gateway icon</p>
                      </div>
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" onClick={() => setEditAutoGateway(null)}>Close</Button>
                      </div>
                    </div>
                  )}

                  {/* NOWPayments Edit Form */}
                  {editAutoGateway === 'nowpayments' && (
                    <div className="space-y-4 pt-2">
                      <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                        <span className="text-sm font-medium">Enable NOWPayments</span>
                        <Switch checked={nowPaymentsSettings.enabled} onCheckedChange={(v) => setNowPaymentsSettings({ ...nowPaymentsSettings, enabled: v })} />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-2">
                          <Label>Min Deposit (USD)</Label>
                          <Input type="number" value={nowPaymentsSettings.min_deposit} onChange={(e) => setNowPaymentsSettings({ ...nowPaymentsSettings, min_deposit: parseInt(e.target.value) || 0 })} className="bg-secondary/50 border-border/50" />
                        </div>
                        <div className="space-y-2">
                          <Label>Max Deposit (USD)</Label>
                          <Input type="number" value={nowPaymentsSettings.max_deposit} onChange={(e) => setNowPaymentsSettings({ ...nowPaymentsSettings, max_deposit: parseInt(e.target.value) || 0 })} className="bg-secondary/50 border-border/50" />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label>Default Cryptocurrency</Label>
                        <Select value={nowPaymentsSettings.default_currency} onValueChange={(v) => setNowPaymentsSettings({ ...nowPaymentsSettings, default_currency: v })}>
                          <SelectTrigger className="bg-secondary/50 border-border/50"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="btc">Bitcoin (BTC)</SelectItem>
                            <SelectItem value="eth">Ethereum (ETH)</SelectItem>
                            <SelectItem value="usdttrc20">USDT (TRC20)</SelectItem>
                            <SelectItem value="usdterc20">USDT (ERC20)</SelectItem>
                            <SelectItem value="ltc">Litecoin (LTC)</SelectItem>
                            <SelectItem value="trx">Tron (TRX)</SelectItem>
                            <SelectItem value="bnbbsc">BNB (BSC)</SelectItem>
                            <SelectItem value="sol">Solana (SOL)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>Gateway Icon URL</Label>
                        <div className="flex gap-2 items-center">
                          {nowPaymentsSettings.icon_url && (
                            <img src={nowPaymentsSettings.icon_url} alt="icon" className="w-8 h-8 rounded-lg object-contain bg-muted/30 border border-border/30" />
                          )}
                          <Input 
                            value={nowPaymentsSettings.icon_url || ''} 
                            onChange={(e) => setNowPaymentsSettings({ ...nowPaymentsSettings, icon_url: e.target.value })} 
                            placeholder="https://example.com/icon.png" 
                            className="bg-secondary/50 border-border/50 flex-1" 
                          />
                        </div>
                        <p className="text-[10px] text-muted-foreground">Paste an image URL for the gateway icon</p>
                      </div>
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" onClick={() => setEditAutoGateway(null)}>Close</Button>
                      </div>
                    </div>
                  )}

                  {/* BlinkPay Edit Form */}
                  {editAutoGateway === 'blinkpay' && (
                    <div className="space-y-4 pt-2">
                      <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                        <span className="text-sm font-medium">Enable BlinkPay</span>
                        <Switch checked={blinkPaySettings.enabled} onCheckedChange={(v) => setBlinkPaySettings({ ...blinkPaySettings, enabled: v })} />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-2">
                          <Label>Min Deposit (USD)</Label>
                          <Input type="number" value={blinkPaySettings.min_deposit} onChange={(e) => setBlinkPaySettings({ ...blinkPaySettings, min_deposit: parseInt(e.target.value) || 0 })} className="bg-secondary/50 border-border/50" />
                        </div>
                        <div className="space-y-2">
                          <Label>Max Deposit (USD)</Label>
                          <Input type="number" value={blinkPaySettings.max_deposit} onChange={(e) => setBlinkPaySettings({ ...blinkPaySettings, max_deposit: parseInt(e.target.value) || 0 })} className="bg-secondary/50 border-border/50" />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-2">
                          <Label>Default Token</Label>
                          <Select value={blinkPaySettings.default_currency} onValueChange={(v) => setBlinkPaySettings({ ...blinkPaySettings, default_currency: v })}>
                            <SelectTrigger className="bg-secondary/50 border-border/50"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="USDT">USDT (Tether)</SelectItem>
                              <SelectItem value="USDC">USDC (USD Coin)</SelectItem>
                              <SelectItem value="TRX">TRX (TRON)</SelectItem>
                              <SelectItem value="BNB">BNB (Binance)</SelectItem>
                              <SelectItem value="TON">TON (Toncoin)</SelectItem>
                              <SelectItem value="SUI">SUI (Sui)</SelectItem>
                              <SelectItem value="NOT">NOT (Notcoin)</SelectItem>
                              <SelectItem value="JST">JST (JUST)</SelectItem>
                              <SelectItem value="HTX">HTX</SelectItem>
                              <SelectItem value="BUSD">BUSD (Binance USD)</SelectItem>
                              <SelectItem value="TBK">TBK Token</SelectItem>
                              <SelectItem value="WBT">WBT</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label>Default Network</Label>
                          <Select value={blinkPaySettings.default_network} onValueChange={(v) => setBlinkPaySettings({ ...blinkPaySettings, default_network: v })}>
                            <SelectTrigger className="bg-secondary/50 border-border/50"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="tron">TRON (TRC20)</SelectItem>
                              <SelectItem value="bsc">BSC (BEP20)</SelectItem>
                              <SelectItem value="ton">TON (Jetton)</SelectItem>
                              <SelectItem value="sui">Sui (Move)</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      {/* Supported tokens info */}
                      <div className="p-3 rounded-lg bg-primary/5 border border-primary/20 space-y-2">
                        <p className="text-xs font-bold text-primary uppercase tracking-wider">Supported Tokens by Network</p>
                        <div className="grid grid-cols-2 gap-2 text-[11px] text-muted-foreground">
                          <div>
                            <p className="font-medium text-foreground text-xs">TRON (TRC20)</p>
                            <p>TRX, USDT, USDC, JST, HTX, TBK, WBT</p>
                          </div>
                          <div>
                            <p className="font-medium text-foreground text-xs">BSC (BEP20)</p>
                            <p>BNB, USDT, USDC, BUSD</p>
                          </div>
                          <div>
                            <p className="font-medium text-foreground text-xs">TON (Jetton)</p>
                            <p>TON, USDT, USDC, NOT</p>
                          </div>
                          <div>
                            <p className="font-medium text-foreground text-xs">Sui (Move)</p>
                            <p>SUI</p>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label>Gateway Icon URL</Label>
                        <div className="flex gap-2 items-center">
                          {blinkPaySettings.icon_url && (
                            <img src={blinkPaySettings.icon_url} alt="icon" className="w-8 h-8 rounded-lg object-contain bg-muted/30 border border-border/30" />
                          )}
                          <Input 
                            value={blinkPaySettings.icon_url || ''} 
                            onChange={(e) => setBlinkPaySettings({ ...blinkPaySettings, icon_url: e.target.value })} 
                            placeholder="https://example.com/icon.png" 
                            className="bg-secondary/50 border-border/50 flex-1" 
                          />
                        </div>
                        <p className="text-[10px] text-muted-foreground">Paste an image URL for the gateway icon</p>
                      </div>
                      <div className="space-y-2">
                        <Label className="flex items-center gap-1.5"><Key className="w-3.5 h-3.5" /> Publishable Key (API Key)</Label>
                        <Input 
                          value={blinkPaySettings.api_key || ''} 
                          onChange={(e) => setBlinkPaySettings({ ...blinkPaySettings, api_key: e.target.value })} 
                          placeholder="pk_live_..." 
                          className="bg-secondary/50 border-border/50 font-mono text-xs" 
                        />
                        <p className="text-[10px] text-muted-foreground">Your BlinkPay publishable/API key (starts with pk_)</p>
                      </div>
                      <div className="space-y-2">
                        <Label className="flex items-center gap-1.5"><Key className="w-3.5 h-3.5" /> Secret Key</Label>
                        <Input 
                          type="password"
                          value={blinkPaySettings.secret_key || ''} 
                          onChange={(e) => setBlinkPaySettings({ ...blinkPaySettings, secret_key: e.target.value })} 
                          placeholder="sk_live_..." 
                          className="bg-secondary/50 border-border/50 font-mono text-xs" 
                        />
                        <p className="text-[10px] text-muted-foreground">Your BlinkPay secret key (starts with sk_)</p>
                      </div>
                      <div className="p-3 rounded-lg bg-success/10 border border-success/20">
                        <p className="text-xs text-success font-medium">✓ Powered by BlinkPay API (blinkpay.cc)</p>
                        <p className="text-[10px] text-success/70 mt-0.5">Keys are securely stored and used for payment processing</p>
                      </div>
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" onClick={() => setEditAutoGateway(null)}>Close</Button>
                      </div>
                    </div>
                  )}

                  {/* AjkerPay Edit Form */}
                  {editAutoGateway === 'ajkerpay' && (
                    <div className="space-y-4 pt-2">
                      <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                        <span className="text-sm font-medium">Enable AjkerPay</span>
                        <Switch checked={ajkerPaySettings.enabled} onCheckedChange={(v) => setAjkerPaySettings({ ...ajkerPaySettings, enabled: v })} />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-2">
                          <Label>Min Deposit</Label>
                          <Input type="number" value={ajkerPaySettings.min_deposit} onChange={(e) => setAjkerPaySettings({ ...ajkerPaySettings, min_deposit: parseInt(e.target.value) || 0 })} className="bg-secondary/50 border-border/50" />
                        </div>
                        <div className="space-y-2">
                          <Label>Max Deposit</Label>
                          <Input type="number" value={ajkerPaySettings.max_deposit} onChange={(e) => setAjkerPaySettings({ ...ajkerPaySettings, max_deposit: parseInt(e.target.value) || 0 })} className="bg-secondary/50 border-border/50" />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label>Currency</Label>
                        <Select value={ajkerPaySettings.currency} onValueChange={(v) => setAjkerPaySettings({ ...ajkerPaySettings, currency: v })}>
                          <SelectTrigger className="bg-secondary/50 border-border/50"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="BDT">BDT (Bangladeshi Taka)</SelectItem>
                            <SelectItem value="USD">USD (US Dollar)</SelectItem>
                          </SelectContent>
                      </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>USD to BDT Rate</Label>
                        <Input type="number" value={ajkerPaySettings.usd_to_bdt_rate} onChange={(e) => setAjkerPaySettings({ ...ajkerPaySettings, usd_to_bdt_rate: parseFloat(e.target.value) || 0 })} className="bg-secondary/50 border-border/50" placeholder="128" />
                        <p className="text-[10px] text-muted-foreground">User enters USD amount, it will be converted to BDT using this rate (e.g., 1 USD = 128 BDT)</p>
                      </div>
                      <div className="space-y-2">
                        <Label>Gateway Icon URL</Label>
                        <div className="flex gap-2 items-center">
                          {ajkerPaySettings.icon_url && (
                            <img src={ajkerPaySettings.icon_url} alt="icon" className="w-8 h-8 rounded-lg object-contain bg-muted/30 border border-border/30" />
                          )}
                          <Input 
                            value={ajkerPaySettings.icon_url || ''} 
                            onChange={(e) => setAjkerPaySettings({ ...ajkerPaySettings, icon_url: e.target.value })} 
                            placeholder="https://example.com/icon.png" 
                            className="bg-secondary/50 border-border/50 flex-1" 
                          />
                        </div>
                        <p className="text-[10px] text-muted-foreground">Paste an image URL for the gateway icon</p>
                      </div>
                      <div className="space-y-2">
                        <Label className="flex items-center gap-1.5"><Key className="w-3.5 h-3.5 text-muted-foreground" /> API Key</Label>
                        <Input 
                          type="password"
                          value={ajkerPaySettings.api_key || ''} 
                          onChange={(e) => setAjkerPaySettings({ ...ajkerPaySettings, api_key: e.target.value })} 
                          placeholder="Enter AjkerPay API Key" 
                          className="bg-secondary/50 border-border/50 font-mono text-xs" 
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="flex items-center gap-1.5"><Key className="w-3.5 h-3.5 text-muted-foreground" /> Secret Key</Label>
                        <Input 
                          type="password"
                          value={ajkerPaySettings.secret_key || ''} 
                          onChange={(e) => setAjkerPaySettings({ ...ajkerPaySettings, secret_key: e.target.value })} 
                          placeholder="Enter AjkerPay Secret Key" 
                          className="bg-secondary/50 border-border/50 font-mono text-xs" 
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="flex items-center gap-1.5"><Key className="w-3.5 h-3.5 text-muted-foreground" /> Brand Key</Label>
                        <Input 
                          type="password"
                          value={ajkerPaySettings.brand_key || ''} 
                          onChange={(e) => setAjkerPaySettings({ ...ajkerPaySettings, brand_key: e.target.value })} 
                          placeholder="Enter AjkerPay Brand Key" 
                          className="bg-secondary/50 border-border/50 font-mono text-xs" 
                        />
                      </div>
                      <div className="p-3 rounded-lg bg-muted/30 border border-border/30">
                        <p className="text-[11px] text-muted-foreground">Get your API Keys from the <a href="https://ajkerpay.xyz/developers" target="_blank" rel="noopener noreferrer" className="text-primary underline">AjkerPay Developer Dashboard</a>.</p>
                      </div>
                      <div className="p-3 rounded-lg bg-success/10 border border-success/20">
                        <p className="text-xs text-success font-medium">✓ Powered by AjkerPay (ajkerpay.xyz)</p>
                        <p className="text-[10px] text-success/70 mt-0.5">Supports bKash, Nagad, Rocket, and other BDT payment methods</p>
                      </div>
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" onClick={() => setEditAutoGateway(null)}>Close</Button>
                      </div>
                    </div>
                  )}
                </DialogContent>
              </Dialog>
              </>
              )}

              {gatewayTab === 'manual' && (
              <>
              {/* Manual/Custom Gateways - Table Style */}
              <div className="glass-card p-6">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                      <Image className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <h2 className="text-lg font-semibold text-foreground">Manual Gateways</h2>
                      <p className="text-sm text-muted-foreground">Add custom deposit methods with wallet addresses</p>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" onClick={addManualGateway} className="gap-1">
                    <Plus className="w-4 h-4" /> Add Gateway
                  </Button>
                </div>

                {/* Mobile Card View */}
                <div className="sm:hidden space-y-3">
                  {manualGateways.length === 0 ? (
                    <div className="py-8 text-center text-sm text-muted-foreground">
                      No manual gateways added yet. Click "Add Gateway" to create one.
                    </div>
                  ) : (
                    manualGateways.map((gw) => (
                      <div key={gw.id} className="p-4 rounded-xl bg-card border border-border/50 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            {gw.icon_url ? (
                              <img src={gw.icon_url} alt={gw.name} className="w-10 h-10 rounded-lg object-contain bg-muted/30" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                            ) : (
                              <div className="w-10 h-10 rounded-lg bg-muted/30 flex items-center justify-center">
                                <CreditCard className="w-4 h-4 text-muted-foreground" />
                              </div>
                            )}
                            <div>
                              <p className="text-sm font-semibold text-foreground">{gw.name || 'Unnamed'}</p>
                              <p className="text-[11px] text-muted-foreground">{gw.network || 'No network'}</p>
                            </div>
                          </div>
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                            gw.is_enabled
                              ? 'bg-success/10 text-success border-success/30'
                              : 'bg-warning/10 text-warning border-warning/30'
                          }`}>
                            {gw.is_enabled ? 'Enabled' : 'Disabled'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <p className="text-xs text-muted-foreground">Limits: ${gw.min_deposit} - ${gw.max_deposit}</p>
                          <div className="flex gap-2">
                            <Button variant="outline" size="sm" className="h-8 gap-1 text-xs" onClick={() => openEditGateway(gw)}>
                              <Pencil className="w-3 h-3" /> Edit
                            </Button>
                            <Button
                              variant="outline" size="sm"
                              className={`h-8 w-8 p-0 ${gw.is_enabled ? 'text-warning border-warning/30' : 'text-success border-success/30'}`}
                              onClick={() => toggleGatewayEnabled(gw.id)}
                            >
                              {gw.is_enabled ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                            </Button>
                            <Button
                              variant="ghost" size="sm"
                              className="h-8 w-8 p-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                              onClick={() => removeManualGateway(gw.id)}
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Desktop Table View */}
                <div className="hidden sm:block rounded-xl border border-border/50 overflow-hidden">
                  {/* Table Header */}
                  <div className="grid grid-cols-[1fr_120px_120px_auto] items-center gap-2 px-4 py-3 bg-primary/10 text-xs font-bold text-primary uppercase tracking-wider">
                    <span>Gateway</span>
                    <span className="text-center">Network</span>
                    <span className="text-center">Status</span>
                    <span className="text-right">Action</span>
                  </div>

                  {/* Table Body */}
                  {manualGateways.length === 0 ? (
                    <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                      No manual gateways added yet. Click "Add Gateway" to create one.
                    </div>
                  ) : (
                    manualGateways.map((gw) => (
                      <div key={gw.id} className="grid grid-cols-[1fr_120px_120px_auto] items-center gap-2 px-4 py-3 border-t border-border/30 hover:bg-muted/20 transition-colors">
                        <div className="flex items-center gap-3 min-w-0">
                          {gw.icon_url ? (
                            <img src={gw.icon_url} alt={gw.name} className="w-8 h-8 rounded-lg object-contain bg-muted/30 flex-shrink-0" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                          ) : (
                            <div className="w-8 h-8 rounded-lg bg-muted/30 flex items-center justify-center flex-shrink-0">
                              <CreditCard className="w-4 h-4 text-muted-foreground" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-foreground truncate">{gw.name || 'Unnamed'}</p>
                            <p className="text-[10px] text-muted-foreground">Min: ${gw.min_deposit} • Max: ${gw.max_deposit}</p>
                          </div>
                        </div>
                        <span className="text-xs text-muted-foreground text-center">{gw.network || '—'}</span>
                        <div className="flex justify-center">
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                            gw.is_enabled
                              ? 'bg-success/10 text-success border-success/30'
                              : 'bg-warning/10 text-warning border-warning/30'
                          }`}>
                            {gw.is_enabled ? 'Enabled' : 'Disabled'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 justify-end">
                          <Button variant="outline" size="sm" className="h-8 gap-1 text-xs" onClick={() => openEditGateway(gw)}>
                            <Pencil className="w-3 h-3" /> Edit
                          </Button>
                          <Button
                            variant="outline" size="sm"
                            className={`h-8 gap-1 text-xs ${gw.is_enabled ? 'text-warning border-warning/30 hover:bg-warning/10' : 'text-success border-success/30 hover:bg-success/10'}`}
                            onClick={() => toggleGatewayEnabled(gw.id)}
                          >
                            {gw.is_enabled ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                          </Button>
                          <Button
                            variant="ghost" size="icon"
                            className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                            onClick={() => removeManualGateway(gw.id)}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
              </>
              )}

              {gatewayTab === 'withdrawal' && (
              <>
              {/* Withdrawal Methods */}
              <div className="glass-card p-6">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                      <ArrowUpRight className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <h2 className="text-lg font-semibold text-foreground">Withdrawal Methods</h2>
                      <p className="text-sm text-muted-foreground">Configure withdrawal options for users</p>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" onClick={addWithdrawalMethod} className="gap-1">
                    <Plus className="w-4 h-4" /> Add Method
                  </Button>
                </div>

                {/* Mobile Card View */}
                <div className="sm:hidden space-y-3">
                  {withdrawalMethods.length === 0 ? (
                    <div className="py-8 text-center text-sm text-muted-foreground">
                      No withdrawal methods added yet. Click "Add Method" to create one.
                    </div>
                  ) : (
                    withdrawalMethods.map((method) => (
                      <div key={method.id} className="p-4 rounded-xl bg-card border border-border/50 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            {method.icon_url ? (
                              <img src={method.icon_url} alt={method.name} className="w-10 h-10 rounded-lg object-contain bg-muted/30" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                            ) : (
                              <div className="w-10 h-10 rounded-lg bg-muted/30 flex items-center justify-center">
                                <ArrowUpRight className="w-4 h-4 text-muted-foreground" />
                              </div>
                            )}
                            <div>
                              <p className="text-sm font-semibold text-foreground">{method.name || 'Unnamed'}</p>
                              <p className="text-[11px] text-muted-foreground">{method.currency} • Charge: {method.fixed_charge} + {method.percent_charge}%</p>
                            </div>
                          </div>
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                            method.is_enabled
                              ? 'bg-success/10 text-success border-success/30'
                              : 'bg-warning/10 text-warning border-warning/30'
                          }`}>
                            {method.is_enabled ? 'Enabled' : 'Disabled'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <p className="text-xs text-muted-foreground">Range: {method.min_amount} - {method.max_amount} {method.currency}</p>
                          <div className="flex gap-2">
                            <Button variant="outline" size="sm" className="h-8 gap-1 text-xs" onClick={() => openEditWithdrawalMethod(method)}>
                              <Pencil className="w-3 h-3" /> Edit
                            </Button>
                            <Button
                              variant="outline" size="sm"
                              className={`h-8 w-8 p-0 ${method.is_enabled ? 'text-warning border-warning/30' : 'text-success border-success/30'}`}
                              onClick={() => toggleWithdrawalMethodEnabled(method.id)}
                            >
                              {method.is_enabled ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                            </Button>
                            <Button
                              variant="ghost" size="sm"
                              className="h-8 w-8 p-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                              onClick={() => removeWithdrawalMethod(method.id)}
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Desktop Table View */}
                <div className="hidden sm:block rounded-xl border border-border/50 overflow-hidden">
                  <div className="grid grid-cols-[1fr_120px_120px_auto] items-center gap-2 px-4 py-3 bg-primary/10 text-xs font-bold text-primary uppercase tracking-wider">
                    <span>Method</span>
                    <span className="text-center">Charges</span>
                    <span className="text-center">Status</span>
                    <span className="text-right">Action</span>
                  </div>

                  {withdrawalMethods.length === 0 ? (
                    <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                      No withdrawal methods added yet. Click "Add Method" to create one.
                    </div>
                  ) : (
                    withdrawalMethods.map((method) => (
                      <div key={method.id} className="grid grid-cols-[1fr_120px_120px_auto] items-center gap-2 px-4 py-3 border-t border-border/30 hover:bg-muted/20 transition-colors">
                        <div className="flex items-center gap-3 min-w-0">
                          {method.icon_url ? (
                            <img src={method.icon_url} alt={method.name} className="w-8 h-8 rounded-lg object-contain bg-muted/30 flex-shrink-0" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                          ) : (
                            <div className="w-8 h-8 rounded-lg bg-muted/30 flex items-center justify-center flex-shrink-0">
                              <ArrowUpRight className="w-4 h-4 text-muted-foreground" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-foreground truncate">{method.name || 'Unnamed'}</p>
                            <p className="text-[10px] text-muted-foreground">{method.currency} • {method.min_amount} - {method.max_amount}</p>
                          </div>
                        </div>
                        <div className="text-center">
                          <p className="text-[10px] text-muted-foreground">{method.fixed_charge} {method.currency} + {method.percent_charge}%</p>
                        </div>
                        <div className="flex justify-center">
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                            method.is_enabled
                              ? 'bg-success/10 text-success border-success/30'
                              : 'bg-warning/10 text-warning border-warning/30'
                          }`}>
                            {method.is_enabled ? 'Enabled' : 'Disabled'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 justify-end">
                          <Button variant="outline" size="sm" className="h-8 gap-1 text-xs" onClick={() => openEditWithdrawalMethod(method)}>
                            <Pencil className="w-3 h-3" /> Edit
                          </Button>
                          <Button
                            variant="outline" size="sm"
                            className={`h-8 gap-1 text-xs ${method.is_enabled ? 'text-warning border-warning/30 hover:bg-warning/10' : 'text-success border-success/30 hover:bg-success/10'}`}
                            onClick={() => toggleWithdrawalMethodEnabled(method.id)}
                          >
                            {method.is_enabled ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                          </Button>
                          <Button
                            variant="ghost" size="icon"
                            className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                            onClick={() => removeWithdrawalMethod(method.id)}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
              </>
              )}

              {/* Withdrawal Method Edit Dialog */}
              <Dialog open={withdrawalEditDialogOpen} onOpenChange={setWithdrawalEditDialogOpen}>
                <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>{editingWithdrawalMethod && withdrawalMethods.find(m => m.id === editingWithdrawalMethod.id) ? 'Edit Withdrawal Method' : 'Add Withdrawal Method'}</DialogTitle>
                  </DialogHeader>
                  {editingWithdrawalMethod && (
                    <div className="space-y-4 pt-2">
                      <div className="space-y-2">
                        <Label>Method Name *</Label>
                        <Input
                          value={editingWithdrawalMethod.name}
                          onChange={(e) => setEditingWithdrawalMethod({ ...editingWithdrawalMethod, name: e.target.value })}
                          placeholder="e.g. USDT (TRC-20)"
                          className="bg-secondary/50 border-border/50"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-2">
                          <Label>Currency *</Label>
                          <Input
                            value={editingWithdrawalMethod.currency}
                            onChange={(e) => setEditingWithdrawalMethod({ ...editingWithdrawalMethod, currency: e.target.value })}
                            placeholder="e.g. USDT, BTC, USD"
                            className="bg-secondary/50 border-border/50"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Icon/Logo URL</Label>
                          <Input
                            value={editingWithdrawalMethod.icon_url}
                            onChange={(e) => setEditingWithdrawalMethod({ ...editingWithdrawalMethod, icon_url: e.target.value })}
                            placeholder="https://..."
                            className="bg-secondary/50 border-border/50"
                          />
                        </div>
                      </div>

                      {/* Range */}
                      <div className="p-3 rounded-lg bg-primary/5 border border-primary/20 space-y-3">
                        <p className="text-xs font-bold text-primary uppercase tracking-wider">Range</p>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <Label className="text-xs">Min Amount</Label>
                            <div className="relative">
                              <Input
                                type="number"
                                value={editingWithdrawalMethod.min_amount}
                                onChange={(e) => setEditingWithdrawalMethod({ ...editingWithdrawalMethod, min_amount: parseFloat(e.target.value) || 0 })}
                                className="bg-secondary/50 border-border/50 pr-16"
                              />
                              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">{editingWithdrawalMethod.currency}</span>
                            </div>
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">Max Amount</Label>
                            <div className="relative">
                              <Input
                                type="number"
                                value={editingWithdrawalMethod.max_amount}
                                onChange={(e) => setEditingWithdrawalMethod({ ...editingWithdrawalMethod, max_amount: parseFloat(e.target.value) || 0 })}
                                className="bg-secondary/50 border-border/50 pr-16"
                              />
                              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">{editingWithdrawalMethod.currency}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Charge */}
                      <div className="p-3 rounded-lg bg-primary/5 border border-primary/20 space-y-3">
                        <p className="text-xs font-bold text-primary uppercase tracking-wider">Charge</p>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <Label className="text-xs">Fixed Charge</Label>
                            <div className="relative">
                              <Input
                                type="number"
                                step="0.001"
                                value={editingWithdrawalMethod.fixed_charge}
                                onChange={(e) => setEditingWithdrawalMethod({ ...editingWithdrawalMethod, fixed_charge: parseFloat(e.target.value) || 0 })}
                                className="bg-secondary/50 border-border/50 pr-16"
                              />
                              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">{editingWithdrawalMethod.currency}</span>
                            </div>
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">Percent Charge</Label>
                            <div className="relative">
                              <Input
                                type="number"
                                step="0.01"
                                value={editingWithdrawalMethod.percent_charge}
                                onChange={(e) => setEditingWithdrawalMethod({ ...editingWithdrawalMethod, percent_charge: parseFloat(e.target.value) || 0 })}
                                className="bg-secondary/50 border-border/50 pr-8"
                              />
                              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">%</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Withdraw Instruction */}
                      <div className="space-y-2">
                        <Label>Withdraw Instruction</Label>
                        <Textarea
                          value={editingWithdrawalMethod.instruction}
                          onChange={(e) => setEditingWithdrawalMethod({ ...editingWithdrawalMethod, instruction: e.target.value })}
                          placeholder="Instructions shown to user during withdrawal..."
                          className="bg-secondary/50 border-border/50 min-h-[80px]"
                          rows={3}
                        />
                      </div>

                      {/* User Data Fields */}
                      <div className="p-3 rounded-lg bg-primary/5 border border-primary/20 space-y-3">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-bold text-primary uppercase tracking-wider">User Data Fields</p>
                          <Button variant="outline" size="sm" onClick={addUserField} className="h-7 gap-1 text-xs">
                            <Plus className="w-3 h-3" /> Add Field
                          </Button>
                        </div>

                        {editingWithdrawalMethod.user_fields.length === 0 ? (
                          <p className="text-xs text-muted-foreground text-center py-2">No custom fields. Click "Add Field" to add user input fields.</p>
                        ) : (
                          <div className="space-y-3">
                            {editingWithdrawalMethod.user_fields.map((field) => (
                              <div key={field.id} className="p-3 rounded-lg bg-card border border-border/50 space-y-2">
                                <div className="space-y-1">
                                  <Label className="text-xs">Label</Label>
                                  <Input
                                    value={field.label}
                                    onChange={(e) => updateUserField(field.id, { label: e.target.value })}
                                    placeholder="e.g. Enter Address"
                                    className="bg-secondary/50 border-border/50 h-8 text-xs"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <Label className="text-xs">Type</Label>
                                  <Select value={field.type} onValueChange={(v: 'text' | 'textarea' | 'select' | 'checkbox') => updateUserField(field.id, { type: v })}>
                                    <SelectTrigger className="bg-secondary/50 border-border/50 h-8 text-xs">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="text">Text</SelectItem>
                                      <SelectItem value="textarea">Textarea</SelectItem>
                                      <SelectItem value="select">Select/Dropdown</SelectItem>
                                      <SelectItem value="checkbox">Checkbox</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                                {(field.type === 'select' || field.type === 'checkbox') && (
                                  <OptionTagInput
                                    options={field.options || []}
                                    onChange={(opts) => updateUserField(field.id, { options: opts })}
                                  />
                                )}
                                <div className="flex items-center justify-between pt-1">
                                  <div className="flex items-center gap-2">
                                    <Switch
                                      checked={field.required !== false}
                                      onCheckedChange={(v) => updateUserField(field.id, { required: v })}
                                    />
                                    <span className="text-[11px] text-muted-foreground">Required</span>
                                  </div>
                                  <Button
                                    variant="ghost" size="sm"
                                    className="h-7 w-7 p-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                                    onClick={() => removeUserField(field.id)}
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </Button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-2">
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={editingWithdrawalMethod.is_enabled}
                            onCheckedChange={(v) => setEditingWithdrawalMethod({ ...editingWithdrawalMethod, is_enabled: v })}
                          />
                          <span className="text-sm text-muted-foreground">{editingWithdrawalMethod.is_enabled ? 'Enabled' : 'Disabled'}</span>
                        </div>
                        <div className="flex gap-2">
                          <Button variant="outline" onClick={() => setWithdrawalEditDialogOpen(false)}>Cancel</Button>
                          <Button onClick={saveWithdrawalMethod}>Save Method</Button>
                        </div>
                      </div>
                    </div>
                  )}
                </DialogContent>
              </Dialog>

              <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
                <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>{editingGateway && manualGateways.find(g => g.id === editingGateway.id) ? 'Edit Gateway' : 'Add Manual Gateway'}</DialogTitle>
                  </DialogHeader>
                  {editingGateway && (
                    <div className="space-y-4 pt-2">
                      <div className="space-y-2">
                        <Label>Gateway Name *</Label>
                        <Input
                          value={editingGateway.name}
                          onChange={(e) => setEditingGateway({ ...editingGateway, name: e.target.value })}
                          placeholder="e.g. USDT (TRC-20)"
                          className="bg-secondary/50 border-border/50"
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-3">
                        <div className="space-y-2">
                          <Label>Currency *</Label>
                          <Input
                            value={editingGateway.currency || ''}
                            onChange={(e) => setEditingGateway({ ...editingGateway, currency: e.target.value })}
                            placeholder="e.g. USDT, BTC, USD"
                            className="bg-secondary/50 border-border/50"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Rate *</Label>
                          <div className="flex items-center">
                            <span className="text-xs text-muted-foreground whitespace-nowrap bg-muted/50 px-2 py-2.5 rounded-l-md border border-r-0 border-border/50">1 USD=</span>
                            <div className="flex-1 min-w-[88px]">
                              <Input
                                type="number"
                                step="0.01"
                                min="0"
                                value={editingGateway.exchange_rate ?? ''}
                                onChange={(e) => setEditingGateway({ ...editingGateway, exchange_rate: e.target.value === '' ? 0 : parseFloat(e.target.value) })}
                                className="bg-secondary/50 border-border/50 rounded-none"
                              />
                            </div>
                            <span className="text-xs font-medium whitespace-nowrap bg-muted/50 px-2 py-2.5 rounded-r-md border border-l-0 border-border/50">{editingGateway.currency || 'USD'}</span>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label>Icon/Logo URL</Label>
                          <Input
                            value={editingGateway.icon_url}
                            onChange={(e) => setEditingGateway({ ...editingGateway, icon_url: e.target.value })}
                            placeholder="https://..."
                            className="bg-secondary/50 border-border/50"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label>Deposit Address *</Label>
                        <Input
                          value={editingGateway.wallet_address}
                          onChange={(e) => setEditingGateway({ ...editingGateway, wallet_address: e.target.value })}
                          placeholder="Deposit wallet address"
                          className="bg-secondary/50 border-border/50"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label>Network</Label>
                        <Input
                          value={editingGateway.network}
                          onChange={(e) => setEditingGateway({ ...editingGateway, network: e.target.value })}
                          placeholder="e.g. TRC20, BEP20, ERC20"
                          className="bg-secondary/50 border-border/50"
                        />
                      </div>

                      {/* Range */}
                      <div className="p-3 rounded-lg bg-primary/5 border border-primary/20 space-y-3">
                        <p className="text-xs font-bold text-primary uppercase tracking-wider">Range</p>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <Label className="text-xs">Minimum Amount *</Label>
                            <div className="relative">
                              <Input
                                type="number"
                                value={editingGateway.min_deposit}
                                onChange={(e) => setEditingGateway({ ...editingGateway, min_deposit: parseFloat(e.target.value) || 0 })}
                                className="bg-secondary/50 border-border/50 pr-16"
                              />
                              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">{editingGateway.currency || 'USD'}</span>
                            </div>
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">Maximum Amount *</Label>
                            <div className="relative">
                              <Input
                                type="number"
                                value={editingGateway.max_deposit}
                                onChange={(e) => setEditingGateway({ ...editingGateway, max_deposit: parseFloat(e.target.value) || 0 })}
                                className="bg-secondary/50 border-border/50 pr-16"
                              />
                              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">{editingGateway.currency || 'USD'}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Charge */}
                      <div className="p-3 rounded-lg bg-primary/5 border border-primary/20 space-y-3">
                        <p className="text-xs font-bold text-primary uppercase tracking-wider">Charge</p>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <Label className="text-xs">Fixed Charge *</Label>
                            <div className="relative">
                              <Input
                                type="number"
                                step="0.001"
                                value={editingGateway.fixed_charge || 0}
                                onChange={(e) => setEditingGateway({ ...editingGateway, fixed_charge: parseFloat(e.target.value) || 0 })}
                                className="bg-secondary/50 border-border/50 pr-16"
                              />
                              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">{editingGateway.currency || 'USD'}</span>
                            </div>
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">Percent Charge *</Label>
                            <div className="relative">
                              <Input
                                type="number"
                                step="0.01"
                                value={editingGateway.percent_charge || 0}
                                onChange={(e) => setEditingGateway({ ...editingGateway, percent_charge: parseFloat(e.target.value) || 0 })}
                                className="bg-secondary/50 border-border/50 pr-8"
                              />
                              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">%</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Deposit Instruction */}
                      <div className="space-y-2">
                        <Label>Deposit Instruction</Label>
                        <Textarea
                          value={editingGateway.instruction || ''}
                          onChange={(e) => setEditingGateway({ ...editingGateway, instruction: e.target.value })}
                          placeholder="Instructions shown to user during deposit..."
                          className="bg-secondary/50 border-border/50 min-h-[80px]"
                          rows={3}
                        />
                      </div>

                      {/* User Data Fields */}
                      <div className="p-3 rounded-lg bg-primary/5 border border-primary/20 space-y-3">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-bold text-primary uppercase tracking-wider">User Data Fields</p>
                          <Button variant="outline" size="sm" onClick={addGatewayUserField} className="h-7 gap-1 text-xs">
                            <Plus className="w-3 h-3" /> Add New
                          </Button>
                        </div>

                        {(!editingGateway.user_fields || editingGateway.user_fields.length === 0) ? (
                          <p className="text-xs text-muted-foreground text-center py-2">No custom fields. Click "Add New" to add user input fields.</p>
                        ) : (
                          <div className="space-y-3">
                            {editingGateway.user_fields.map((field) => (
                              <div key={field.id} className="p-3 rounded-lg bg-card border border-border/50 space-y-2">
                                <div className="space-y-1">
                                  <Label className="text-xs">Label</Label>
                                  <Input
                                    value={field.label}
                                    onChange={(e) => updateGatewayUserField(field.id, { label: e.target.value })}
                                    placeholder="e.g. Transaction Hash"
                                    className="bg-secondary/50 border-border/50 h-8 text-xs"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <Label className="text-xs">Type</Label>
                                  <Select value={field.type} onValueChange={(v: 'text' | 'textarea' | 'select' | 'checkbox') => updateGatewayUserField(field.id, { type: v })}>
                                    <SelectTrigger className="bg-secondary/50 border-border/50 h-8 text-xs">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="text">Text</SelectItem>
                                      <SelectItem value="textarea">Textarea</SelectItem>
                                      <SelectItem value="select">Select/Dropdown</SelectItem>
                                      <SelectItem value="checkbox">Checkbox</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                                {(field.type === 'select' || field.type === 'checkbox') && (
                                  <OptionTagInput
                                    options={field.options || []}
                                    onChange={(opts) => updateGatewayUserField(field.id, { options: opts })}
                                  />
                                )}
                                <div className="flex items-center justify-between pt-1">
                                  <div className="flex items-center gap-2">
                                    <Switch
                                      checked={field.required !== false}
                                      onCheckedChange={(v) => updateGatewayUserField(field.id, { required: v })}
                                    />
                                    <span className="text-[11px] text-muted-foreground">Required</span>
                                  </div>
                                  <Button
                                    variant="ghost" size="sm"
                                    className="h-7 w-7 p-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                                    onClick={() => removeGatewayUserField(field.id)}
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </Button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-2">
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={editingGateway.is_enabled}
                            onCheckedChange={(v) => setEditingGateway({ ...editingGateway, is_enabled: v })}
                          />
                          <span className="text-sm text-muted-foreground">{editingGateway.is_enabled ? 'Enabled' : 'Disabled'}</span>
                        </div>
                        <div className="flex gap-2">
                          <Button variant="outline" onClick={() => setEditDialogOpen(false)}>Cancel</Button>
                          <Button onClick={saveEditingGateway}>Save Gateway</Button>
                        </div>
                      </div>
                    </div>
                  )}
                </DialogContent>
              </Dialog>

              {/* API Configuration Overview */}
              <div className="glass-card p-6">
                <div className="flex items-center gap-3 mb-4">
                  <Settings2 className="w-5 h-5 text-muted-foreground" />
                  <h2 className="text-lg font-semibold text-foreground">API Configuration</h2>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                    <span className="text-sm text-foreground">NOWPAYBD_API_KEY</span>
                    <span className="text-xs text-success">✓ Configured</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                    <span className="text-sm text-foreground">NOWPAYBD_SECRET_KEY</span>
                    <span className="text-xs text-success">✓ Configured</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                    <span className="text-sm text-foreground">NOWPAYBD_BRAND_KEY</span>
                    <span className="text-xs text-success">✓ Configured</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                    <span className="text-sm text-foreground">NAGAD_MERCHANT_ID</span>
                    <span className="text-xs text-success">✓ Configured</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                    <span className="text-sm text-foreground">NAGAD_MERCHANT_NUMBER</span>
                    <span className="text-xs text-success">✓ Configured</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                    <span className="text-sm text-foreground">NAGAD_MERCHANT_PRIVATE_KEY</span>
                    <span className="text-xs text-success">✓ Configured</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                    <span className="text-sm text-foreground">NOWPAYMENTS_API_KEY</span>
                    <span className="text-xs text-success">✓ Configured</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                    <span className="text-sm text-foreground">NOWPAYMENTS_IPN_SECRET</span>
                    <span className="text-xs text-success">✓ Configured</span>
                  </div>
                </div>
              </div>

              {/* Mobile Save Button */}
              <div className="lg:hidden">
                <Button 
                  variant="hero" 
                  className="w-full gap-2" 
                  onClick={handleSaveAll}
                  disabled={isSaving}
                >
                  {isSaving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  Save All Changes
                </Button>
              </div>
            </>
          )}
        </main>
      </div>

      {/* Mobile Floating Save Button */}
      <div className="sm:hidden fixed bottom-4 left-4 right-4 z-50">
        <Button 
          className="w-full gap-2 h-12 rounded-xl shadow-lg admin-primary-btn" 
          onClick={handleSaveAll}
          disabled={isSaving}
        >
          {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Save All Changes
        </Button>
      </div>
    </div>
  );
};

export default AdminPaymentSettings;
