import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowRight, Activity, Zap, Shield, Globe, ClipboardCheck } from "lucide-react";
import { Separator } from "@/components/ui/separator";

// Added "Presales" to the dashboard sections
const dashboardLinks = [
  {
    name: "LPA Consolidated",
    description: "Detailed Last Packet Analysis, Aging, and Severity.",
    href: "/client/lpa_consolidated",
    icon: Activity,
    color: "border-indigo-500",
    text_color: "text-indigo-400",
  },
  {
    name: "Network Traffic",
    description: "View real-time and historical bandwidth utilization.",
    href: "/client/traffic",
    icon: Zap,
    color: "border-yellow-500",
    text_color: "text-yellow-400",
  },
  {
    name: "Fueling Ticket",
    description: "Monitor uptime, downtime, and SLA compliance metrics.",
    href: "/client/fuelingTicket",
    icon: Globe,
    color: "border-green-500",
    text_color: "text-green-400",
  },
  {
    name: "SSL Records",
    description: "Track certificate expiration and renewal status.",
    href: "/client/ssl",
    icon: Shield,
    color: "border-red-500",
    text_color: "text-red-400",
  },
  {
    name: "Presales",
    description: "Track feasibility requests, site details, and bandwidth status.",
    href: "/client/presales",
    icon: ClipboardCheck,
    color: "border-blue-500",
    text_color: "text-blue-400",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen p-8 bg-gray-950 text-foreground">
      <div className="max-w-7xl mx-auto py-12">
        
        {/* Enhanced Header with Gradient */}
        <h1 className="text-5xl font-extrabold mb-3 bg-clip-text text-transparent bg-gradient-to-r from-gray-50 to-gray-300">
          Analytics Dashboard
        </h1>
        <p className="text-xl text-gray-400 mb-8">
          Welcome back. Select a domain to start your data analysis.
        </p>
        
        <Separator className="mb-10 bg-gray-700 h-[1px]" />

        {/* Updated grid to xl:grid-cols-3 or let it wrap naturally with xl:grid-cols-4 */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
          {dashboardLinks.map((dashboard) => (
            <Link key={dashboard.name} href={dashboard.href}>
              <Card 
                className={`transition-all duration-300 transform 
                           hover:scale-[1.03] hover:shadow-2xl hover:shadow-gray-900/50
                           bg-gray-900 border-t-8 ${dashboard.color} 
                           cursor-pointer border-opacity-90 rounded-xl h-full`}
              >
                <CardHeader className="p-6">
                  <dashboard.icon className={`w-8 h-8 mb-4 ${dashboard.text_color}`} />
                  <CardTitle className="text-2xl font-bold text-gray-100 mb-1">
                    {dashboard.name}
                  </CardTitle>
                  <CardDescription className="text-gray-400 text-base">
                    {dashboard.description}
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-2 pb-6 px-6">
                    <div className="flex items-center text-sm font-semibold text-indigo-400 group">
                        Explore Now 
                        <ArrowRight className="w-4 h-4 ml-2 transition-transform group-hover:translate-x-1" />
                    </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}