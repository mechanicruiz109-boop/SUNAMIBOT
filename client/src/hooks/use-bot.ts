import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";
import type { 
  InsertBotSettings, 
  InsertBotState, 
  InsertGenes,
  InsertOpenPosition
} from "@shared/schema";

// Helper for safe parsing response
const parseResponse = <T>(schema: any, data: any) => {
  const result = schema.safeParse(data);
  if (!result.success) {
    console.error("Zod Validation Failed:", result.error);
    // In production we might want to throw, but for now return raw data if parse fails to avoid breaking UI
    // throw new Error("Invalid API response"); 
    return data as T;
  }
  return result.data as T;
};

// --- Settings ---

export function useBotSettings() {
  return useQuery({
    queryKey: [api.settings.get.path],
    queryFn: async () => {
      const res = await fetch(api.settings.get.path);
      if (!res.ok) throw new Error("Failed to fetch settings");
      return parseResponse(api.settings.get.responses[200], await res.json());
    },
  });
}

export function useUpdateSettings() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (updates: Partial<InsertBotSettings>) => {
      const res = await fetch(api.settings.update.path, {
        method: api.settings.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (!res.ok) throw new Error("Failed to update settings");
      return parseResponse(api.settings.update.responses[200], await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.settings.get.path] });
      toast({ title: "Settings Updated", description: "Bot configuration saved successfully." });
    },
    onError: (err) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  });
}

// --- State ---

export function useBotState() {
  return useQuery({
    queryKey: [api.state.get.path],
    queryFn: async () => {
      const res = await fetch(api.state.get.path);
      if (!res.ok) throw new Error("Failed to fetch state");
      return parseResponse(api.state.get.responses[200], await res.json());
    },
    refetchInterval: 5000, // Refresh state frequently
  });
}

export function useUpdateState() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (updates: Partial<InsertBotState>) => {
      const res = await fetch(api.state.update.path, {
        method: api.state.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (!res.ok) throw new Error("Failed to update state");
      return parseResponse(api.state.update.responses[200], await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.state.get.path] });
      toast({ title: "State Updated", description: "Bot state modified." });
    },
  });
}

// --- Genes (Brain) ---

export function useGenes() {
  return useQuery({
    queryKey: [api.genes.get.path],
    queryFn: async () => {
      const res = await fetch(api.genes.get.path);
      if (!res.ok) throw new Error("Failed to fetch genes");
      return parseResponse(api.genes.get.responses[200], await res.json());
    },
  });
}

export function useUpdateGenes() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (updates: Partial<InsertGenes>) => {
      const res = await fetch(api.genes.update.path, {
        method: api.genes.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (!res.ok) throw new Error("Failed to update genes");
      return parseResponse(api.genes.update.responses[200], await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.genes.get.path] });
      toast({ title: "Brain Updated", description: "Genetic algorithm parameters saved." });
    },
  });
}

// --- Positions ---

export function usePositions() {
  return useQuery({
    queryKey: [api.positions.list.path],
    queryFn: async () => {
      const res = await fetch(api.positions.list.path);
      if (!res.ok) throw new Error("Failed to fetch positions");
      return parseResponse(api.positions.list.responses[200], await res.json());
    },
    refetchInterval: 5000,
  });
}

export function useCreatePosition() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (position: InsertOpenPosition) => {
      const res = await fetch(api.positions.create.path, {
        method: api.positions.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(position),
      });
      if (!res.ok) throw new Error("Failed to create position");
      return parseResponse(api.positions.create.responses[201], await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.positions.list.path] });
      toast({ title: "Position Opened", description: "New trade position created successfully." });
    },
  });
}

export function useClosePosition() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.positions.delete.path, { id });
      const res = await fetch(url, { method: api.positions.delete.method });
      if (!res.ok) throw new Error("Failed to close position");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.positions.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.history.list.path] }); // Closing likely creates history
      toast({ title: "Position Closed", description: "Trade settled." });
    },
  });
}

// --- History ---

export function useHistory() {
  return useQuery({
    queryKey: [api.history.list.path],
    queryFn: async () => {
      const res = await fetch(api.history.list.path);
      if (!res.ok) throw new Error("Failed to fetch history");
      return parseResponse(api.history.list.responses[200], await res.json());
    },
  });
}
