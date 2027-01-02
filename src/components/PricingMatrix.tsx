import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { 
  TIER_PRICES, 
  ADDITIONAL_SERVICE_COSTS,
  SERVICE_LABELS,
  SERVICE_NOTES,
} from "@/utils/pricing";
import { Package } from "lucide-react";

const PricingMatrix = () => {
  
  const tiers = Object.entries(TIER_PRICES).map(([id, price]) => ({
    id,
    name: id.replace('-', ' '),
    price,
  }));

  const additionalServices = Object.entries(ADDITIONAL_SERVICE_COSTS).map(([id, price]) => ({
    id,
    name: id === 'asap' ? 'As soon as humanly possible' : SERVICE_LABELS[id] || id.replace('-', ' '),
    note: SERVICE_NOTES[id],
    price,
  }));

  return (
    <Card className="shadow-lg border-none rounded-[32px] overflow-hidden">
      <CardHeader className="bg-primary text-white p-6 md:p-8">
        <CardTitle className="text-3xl font-black">Pricing Matrix</CardTitle>
      </CardHeader>
      <CardContent className="p-5 md:p-8">
        <div className="border border-primary/15 rounded-2xl overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-secondary/20 border-primary/15">
                <TableHead className="font-black text-primary py-4 px-4 md:py-6 md:px-6">Tier</TableHead>
                <TableHead className="font-black text-primary py-4 px-4 md:py-6 md:px-6">Description</TableHead>
                <TableHead className="hidden sm:table-cell text-right font-black text-primary py-6 px-6">Base Price</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tiers.map((tier) => (
                <TableRow key={tier.id} className="border-primary/15 hover:bg-secondary/10">
                  <TableCell className="font-black capitalize align-top sm:align-middle py-5 px-4 md:py-6 md:px-6 text-primary">
                    {tier.name}
                    {/* The price column is off-screen on phones, so show it here instead. */}
                    <span className="block sm:hidden mt-1 text-lg text-accent">${tier.price.toFixed(2)}</span>
                  </TableCell>
                  <TableCell className="text-sm text-gray-600 py-5 px-4 md:py-6 md:px-6">
                    {tier.id === 'note-bash' && "A simple, one-pass recording with the melody 'bashed out'. Functional reference for learning notes."}
                    {tier.id === 'audition-ready' && "A detailed, comprehensive and expressive recording of a 16/32 bar cut. Performance quality."}
                    {tier.id === 'full-song' && "A concert-level, comprehensive performance of the complete piece. Fully voiced and dynamically shaped."}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell text-right font-black text-xl text-accent py-6 px-6">
                    ${tier.price.toFixed(2)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        
        <div className="mt-12">
          <h3 className="text-xl font-black mb-6 text-primary uppercase tracking-widest">Additional Services</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {additionalServices.map((service) => (
              <Card key={service.id} className="border-2 border-gray-100 rounded-2xl shadow-sm">
                <CardContent className="p-6">
                  <div className="flex flex-col items-center text-center gap-2">
                    <span className="font-black text-primary">{service.name}</span>
                    <Badge variant="default" className="bg-accent text-white font-black">
                      {service.price ? `+$${service.price.toFixed(2)}` : 'Free'}
                    </Badge>
                    {service.note && <span className="text-xs text-gray-500 font-medium">{service.note}</span>}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
        
        <div className="mt-12 p-6 md:p-8 bg-primary text-white rounded-[24px] md:rounded-[32px] shadow-xl">
          <h3 className="font-black text-xl mb-4 flex items-center gap-2">
            <Package className="text-accent shrink-0" aria-hidden="true" />
            Season Pack — $75
          </h3>
          <p className="text-white/70 font-medium mb-4">
            Get 3 Audition Ready tracks and save $15. Credits are added to your account, ready to apply on the request form.
          </p>
          <ul className="text-sm space-y-2 text-white/60 font-bold">
            <li>• Save $15.00 compared to individual orders</li>
            <li>• Valid for 6 months from purchase</li>
            <li>• Redeemable for any Audition Ready tier track</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};

export default PricingMatrix;
