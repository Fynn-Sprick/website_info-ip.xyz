import { Header } from "@/components/header"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { HelpCircle, Shield, Globe, Mail, Search, Zap } from "lucide-react"

export default function HelpPage() {
  return (
    <>
      <Header />
      <div className="min-h-screen bg-gray-900 text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-0">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-white mb-4">Help & FAQ</h1>
            <p className="text-gray-300 max-w-2xl mx-auto">
              Find answers to common questions about our tools and services.
            </p>
          </div>

          {/* Quick Help Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <Card className="text-center bg-gray-800 border-gray-700">
              <CardContent className="pt-6">
                <Globe className="w-8 h-8 text-blue-400 mx-auto mb-3" />
                <h3 className="font-semibold mb-2 text-white">IP Tools</h3>
                <p className="text-sm text-gray-300">Check your IP, location, and network information</p>
              </CardContent>
            </Card>
            <Card className="text-center bg-gray-800 border-gray-700">
              <CardContent className="pt-6">
                <Shield className="w-8 h-8 text-green-400 mx-auto mb-3" />
                <h3 className="font-semibold mb-2 text-white">Privacy Tools</h3>
                <p className="text-sm text-gray-300">Test for DNS leaks, WebRTC leaks, and more</p>
              </CardContent>
            </Card>
            <Card className="text-center bg-gray-800 border-gray-700">
              <CardContent className="pt-6">
                <Search className="w-8 h-8 text-purple-400 mx-auto mb-3" />
                <h3 className="font-semibold mb-2 text-white">Lookup Tools</h3>
                <p className="text-sm text-gray-300">WHOIS, DNS, and domain information</p>
              </CardContent>
            </Card>
          </div>

          {/* FAQ Sections */}
          <div className="space-y-6">
            <Card className="bg-gray-800 border-gray-700">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <HelpCircle className="w-5 h-5" />
                  General Questions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Accordion type="single" collapsible className="w-full">
                  <AccordionItem value="what-is-whoer" className="border-gray-600">
                    <AccordionTrigger className="text-white hover:text-gray-300">What is info-ip.xyz?</AccordionTrigger>
                    <AccordionContent className="text-gray-300">
                      info-ip.xyz is a comprehensive suite of online privacy and network tools that help you check your
                      IP address, test for various types of leaks, perform DNS lookups, and analyze your online
                      anonymity. All tools are free to use and don't require registration.
                    </AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="how-accurate" className="border-gray-600">
                    <AccordionTrigger className="text-white hover:text-gray-300">
                      How accurate are the results?
                    </AccordionTrigger>
                    <AccordionContent className="text-gray-300">
                      Our tools use reliable public databases and real-time testing methods. IP geolocation is typically
                      accurate to the city level, while technical tests (DNS leaks, WebRTC) provide precise results.
                      However, some information may vary depending on your ISP and network configuration.
                    </AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="data-storage" className="border-gray-600">
                    <AccordionTrigger className="text-white hover:text-gray-300">
                      Do you store my data?
                    </AccordionTrigger>
                    <AccordionContent className="text-gray-300">
                      No, we don't store any personal data or test results. All tests are performed in real-time, and
                      results are only displayed to you during your session. We respect your privacy and don't track or
                      log your activities.
                    </AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="free-service" className="border-gray-600">
                    <AccordionTrigger className="text-white hover:text-gray-300">
                      Is this service completely free?
                    </AccordionTrigger>
                    <AccordionContent className="text-gray-300">
                      Yes, all our tools are completely free to use with no hidden costs, registration requirements, or
                      usage limits. The service is supported by the hosting platform and created as an educational
                      project.
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </CardContent>
            </Card>

            <Card className="bg-gray-800 border-gray-700">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <Globe className="w-5 h-5" />
                  IP & Location Tools
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Accordion type="single" collapsible className="w-full">
                  <AccordionItem value="ip-accuracy" className="border-gray-600">
                    <AccordionTrigger className="text-white hover:text-gray-300">
                      Why might my location be wrong?
                    </AccordionTrigger>
                    <AccordionContent className="text-gray-300">
                      IP geolocation databases may not always reflect your exact location. Factors include: your ISP's
                      infrastructure, use of VPN/proxy services, mobile networks, and database update frequency. The
                      location shown is typically your ISP's registered location, not your physical address.
                    </AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="multiple-ips" className="border-gray-600">
                    <AccordionTrigger className="text-white hover:text-gray-300">
                      Why do I see different IP addresses?
                    </AccordionTrigger>
                    <AccordionContent className="text-gray-300">
                      You might see different IPs due to: IPv4 vs IPv6 addresses, load balancing by your ISP, dynamic IP
                      assignment, or if you're using multiple network connections. This is normal behavior for most
                      internet connections.
                    </AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="vpn-detection" className="border-gray-600">
                    <AccordionTrigger className="text-white hover:text-gray-300">
                      Can you detect if I'm using a VPN?
                    </AccordionTrigger>
                    <AccordionContent className="text-gray-300">
                      Our tools can identify some characteristics that suggest VPN usage, such as: known VPN server IP
                      ranges, hosting provider networks, and certain network configurations. However, detection isn't
                      100% accurate as VPN technology constantly evolves.
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </CardContent>
            </Card>

            <Card className="bg-gray-800 border-gray-700">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <Shield className="w-5 h-5" />
                  Privacy & Security Tests
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Accordion type="single" collapsible className="w-full">
                  <AccordionItem value="dns-leak" className="border-gray-600">
                    <AccordionTrigger className="text-white hover:text-gray-300">What is a DNS leak?</AccordionTrigger>
                    <AccordionContent className="text-gray-300">
                      A DNS leak occurs when your device bypasses your VPN's DNS servers and uses your ISP's DNS servers
                      instead. This can reveal your browsing activity and real location even when using a VPN. Our test
                      checks which DNS servers your browser is actually using.
                    </AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="webrtc-leak" className="border-gray-600">
                    <AccordionTrigger className="text-white hover:text-gray-300">
                      What is WebRTC and why does it leak?
                    </AccordionTrigger>
                    <AccordionContent className="text-gray-300">
                      WebRTC (Web Real-Time Communication) is a browser feature that enables direct peer-to-peer
                      communication. It can reveal your real IP address even when using a VPN by making direct network
                      requests. Our test checks if your browser exposes your real IP through WebRTC.
                    </AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="browser-fingerprint" className="border-gray-600">
                    <AccordionTrigger className="text-white hover:text-gray-300">
                      What is browser fingerprinting?
                    </AccordionTrigger>
                    <AccordionContent className="text-gray-300">
                      Browser fingerprinting is a technique that collects information about your browser and device to
                      create a unique identifier. This includes screen resolution, installed fonts, plugins, and other
                      characteristics. Our tool shows what information your browser reveals.
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </CardContent>
            </Card>

            <Card className="bg-gray-800 border-gray-700">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <Search className="w-5 h-5" />
                  Lookup Tools
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Accordion type="single" collapsible className="w-full">
                  <AccordionItem value="whois-info" className="border-gray-600">
                    <AccordionTrigger className="text-white hover:text-gray-300">
                      What information does WHOIS provide?
                    </AccordionTrigger>
                    <AccordionContent className="text-gray-300">
                      WHOIS provides registration information for domains and IP addresses, including: registrar
                      details, registration and expiration dates, name servers, and sometimes contact information
                      (though often privacy-protected). For IP addresses, it shows the organization that owns the IP
                      block.
                    </AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="dns-records" className="border-gray-600">
                    <AccordionTrigger className="text-white hover:text-gray-300">
                      What are DNS records and why are they important?
                    </AccordionTrigger>
                    <AccordionContent className="text-gray-300">
                      DNS records are instructions that tell the internet how to handle requests for a domain. Common
                      types include: A records (IPv4 addresses), AAAA records (IPv6 addresses), MX records (email
                      servers), and CNAME records (aliases). They're essential for website and email functionality.
                    </AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="email-test" className="border-gray-600">
                    <AccordionTrigger className="text-white hover:text-gray-300">
                      What does the email test check?
                    </AccordionTrigger>
                    <AccordionContent className="text-gray-300">
                      Our email test analyzes a domain's email configuration, including: MX records (mail servers), SPF
                      records (sender authentication), DKIM signatures (message integrity), DMARC policies (email
                      security), and IPv6 support. This helps identify potential email delivery issues.
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </CardContent>
            </Card>

            <Card className="bg-gray-800 border-gray-700">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <Zap className="w-5 h-5" />
                  Technical Support
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Accordion type="single" collapsible className="w-full">
                  <AccordionItem value="browser-support" className="border-gray-600">
                    <AccordionTrigger className="text-white hover:text-gray-300">
                      Which browsers are supported?
                    </AccordionTrigger>
                    <AccordionContent className="text-gray-300">
                      Our tools work with all modern browsers including Chrome, Firefox, Safari, Edge, and Opera. Some
                      tests may behave differently depending on browser security settings and features. For best
                      results, use an up-to-date browser version.
                    </AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="mobile-support" className="border-gray-600">
                    <AccordionTrigger className="text-white hover:text-gray-300">
                      Do the tools work on mobile devices?
                    </AccordionTrigger>
                    <AccordionContent className="text-gray-300">
                      Yes, all our tools are responsive and work on mobile devices. However, some tests (like WebRTC
                      leak detection) may behave differently on mobile browsers due to different implementations and
                      security restrictions.
                    </AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="slow-results" className="border-gray-600">
                    <AccordionTrigger className="text-white hover:text-gray-300">
                      Why are some tests slow?
                    </AccordionTrigger>
                    <AccordionContent className="text-gray-300">
                      Some tests may take time due to: network latency, DNS resolution delays, multiple server queries,
                      or comprehensive security checks. Tests like email configuration analysis need to query multiple
                      DNS records and servers, which can take several seconds.
                    </AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="report-issue" className="border-gray-600">
                    <AccordionTrigger className="text-white hover:text-gray-300">
                      How can I report a bug or issue?
                    </AccordionTrigger>
                    <AccordionContent className="text-gray-300">
                      If you encounter any issues or have suggestions, please use our contact form or send an email to
                      info@info-ip.xyz. Include details about your browser, the specific tool, and what happened. We
                      appreciate your feedback!
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </>
  )
}
