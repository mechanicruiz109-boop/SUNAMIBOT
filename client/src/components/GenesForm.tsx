import { useGenes, useUpdateGenes } from "@/hooks/use-bot";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { insertGenesSchema } from "@shared/schema";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useEffect } from "react";
import { BrainCircuit, Loader2 } from "lucide-react";

const formSchema = insertGenesSchema.extend({
  rsiP: z.coerce.number(),
  rsiSv: z.coerce.number(),
  rsiSc: z.coerce.number(),
  emaR: z.coerce.number(),
  emaL: z.coerce.number(),
  volM: z.coerce.number(),
});

export function GenesForm() {
  const { data: genes, isLoading } = useGenes();
  const { mutate: updateGenes, isPending } = useUpdateGenes();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      rsiP: 14,
      rsiSv: 30,
      rsiSc: 70,
      emaR: 9,
      emaL: 21,
      volM: 1.5,
    },
  });

  useEffect(() => {
    if (genes && Object.keys(genes).length > 0) {
      const g = genes as any;
      form.reset({
        rsiP: g.rsiP,
        rsiSv: g.rsiSv,
        rsiSc: g.rsiSc,
        emaR: g.emaR,
        emaL: g.emaL,
        volM: g.volM,
      });
    }
  }, [genes, form]);

  const onSubmit = (data: z.infer<typeof formSchema>) => {
    updateGenes(data);
  };

  if (isLoading) return <div className="p-8 flex justify-center"><Loader2 className="animate-spin" /></div>;

  return (
    <Card className="h-full glass-panel">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BrainCircuit className="h-5 w-5 text-primary" />
          Parámetros Neuronales
        </CardTitle>
        <CardDescription>Parámetros de salida del algoritmo genético.</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="rsiP"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Periodo RSI</FormLabel>
                    <FormControl><Input type="number" {...field} className="font-mono" /></FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="volM"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Multiplicador Vol</FormLabel>
                    <FormControl><Input type="number" step="0.1" {...field} className="font-mono" /></FormControl>
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="rsiSv"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Sobreventa (Compra)</FormLabel>
                    <FormControl><Input type="number" {...field} className="font-mono text-success" /></FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="rsiSc"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Sobrecompra (Venta)</FormLabel>
                    <FormControl><Input type="number" {...field} className="font-mono text-destructive" /></FormControl>
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="emaR"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>EMA Rápida</FormLabel>
                    <FormControl><Input type="number" {...field} className="font-mono" /></FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="emaL"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>EMA Lenta</FormLabel>
                    <FormControl><Input type="number" {...field} className="font-mono" /></FormControl>
                  </FormItem>
                )}
              />
            </div>

            <Button type="submit" variant="secondary" className="w-full mt-4" disabled={isPending}>
              {isPending ? "Evolucionando..." : "Actualizar Genética"}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
