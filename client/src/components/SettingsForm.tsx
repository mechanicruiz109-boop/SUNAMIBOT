import { useBotSettings, useUpdateSettings, useBotState, useUpdateState } from "@/hooks/use-bot";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { insertBotSettingsSchema } from "@shared/schema";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useEffect } from "react";
import { Loader2, Save } from "lucide-react";

// Add validation coercions for number inputs
const formSchema = insertBotSettingsSchema.extend({
  initialCapital: z.coerce.number().min(0),
  baseRisk: z.coerce.number().min(0).max(1),
  maxDailyDrawdown: z.coerce.number().min(0).max(1),
  commissionPct: z.coerce.number().min(0).max(1),
});

export function SettingsForm() {
  const { data: settings, isLoading: isLoadingSettings } = useBotSettings();
  const { mutate: updateSettings, isPending: isUpdating } = useUpdateSettings();
  const { mutate: updateState } = useUpdateState();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      mode: "TESTNET",
      symbol: "BTCUSDT",
      initialCapital: 1000,
      baseRisk: 0.01,
      maxDailyDrawdown: 0.05,
      commissionPct: 0.0004,
      isActive: false,
    },
  });

  // Load data into form when fetched
  useEffect(() => {
    if (settings && Object.keys(settings).length > 0) {
      const s = settings as any;
      form.reset({
        mode: s.mode || "TESTNET",
        symbol: s.symbol || "BTCUSDT",
        initialCapital: s.initialCapital,
        baseRisk: s.baseRisk,
        maxDailyDrawdown: s.maxDailyDrawdown,
        commissionPct: s.commissionPct,
        isActive: s.isActive,
      });
    }
  }, [settings, form]);

  const onSubmit = (data: z.infer<typeof formSchema>) => {
    updateSettings(data);
    
    // Also update state cap if initial capital changed significantly
    if (settings && Object.keys(settings).length > 0) {
       const s = settings as any;
       if (Math.abs(s.initialCapital - data.initialCapital) > 1) {
          updateState({ currentCapital: data.initialCapital, peakCapital: data.initialCapital });
       }
    }
  };

  if (isLoadingSettings) return <div className="p-8 flex justify-center"><Loader2 className="animate-spin" /></div>;

  return (
    <Card className="h-full glass-panel">
      <CardHeader>
        <CardTitle>Configuración del Bot</CardTitle>
        <CardDescription>Gestión de riesgos y conexión con el exchange.</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm col-span-2">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Estado del Bot</FormLabel>
                      <FormDescription>
                        {field.value ? "El bot está escaneando y operando actualmente." : "El trading está pausado."}
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="mode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Entorno</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value || "TESTNET"}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Seleccionar modo" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="TESTNET">Testnet (Prueba)</SelectItem>
                        <SelectItem value="REAL">Live (Dinero Real)</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="symbol"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Par de Trading</FormLabel>
                    <FormControl>
                      <Input {...field} className="font-mono" />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
               <FormField
                control={form.control}
                name="initialCapital"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Capital Inicial ($)</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" {...field} className="font-mono" />
                    </FormControl>
                  </FormItem>
                )}
              />
               <FormField
                control={form.control}
                name="commissionPct"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tasa de Comisión</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.0001" {...field} className="font-mono" />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="baseRisk"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Riesgo por Trade</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" {...field} className="font-mono" />
                    </FormControl>
                    <FormDescription className="text-xs">
                      Decimal (0.01 = 1%)
                    </FormDescription>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="maxDailyDrawdown"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Max Drawdown Diario</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" {...field} className="font-mono" />
                    </FormControl>
                    <FormDescription className="text-xs">
                      Decimal (0.05 = 5%)
                    </FormDescription>
                  </FormItem>
                )}
              />
            </div>

            <Button 
              type="submit" 
              className="w-full bg-primary hover:bg-primary/90 mt-4" 
              disabled={isUpdating}
            >
              {isUpdating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
              Guardar Configuración
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
