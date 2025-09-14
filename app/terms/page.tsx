import type { Metadata } from "next"
import { Header } from "@/components/header"

export const metadata: Metadata = {
  title: "Terms of Service - info-ip.xyz",
  description: "Terms of service for info-ip.xyz",
  robots: {
    index: false,
    follow: false,
    noarchive: true,
    nosnippet: true,
  },
}

const TermsPage = () => {
  return (
    <>
      <Header />
      <main className="min-h-screen bg-gray-900">
        <div className="container mx-auto py-12 px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-semibold text-white mb-6">Terms and Conditions</h1>

          <div className="bg-gray-800 rounded-lg shadow-md p-6 text-white">
            <h2 className="text-2xl font-semibold mb-4">1. Acceptance of Terms</h2>
            <p className="mb-4">
              By accessing or using our website, you agree to be bound by these Terms and Conditions. If you do not
              agree with any part of these terms, you may not use our website.
            </p>

            <h2 className="text-2xl font-semibold mb-4">2. Use of Website</h2>
            <p className="mb-4">
              You agree to use our website only for lawful purposes and in a manner that does not infringe the rights of
              or restrict or inhibit the use and enjoyment of the website by any third party.
            </p>

            <h2 className="text-2xl font-semibold mb-4">3. Intellectual Property</h2>
            <p className="mb-4">
              The content, layout, design, data, databases and graphics on this website are protected by intellectual
              property laws and are owned by us or our licensors. Unless expressly permitted in writing, you may not
              copy, reproduce, modify, distribute, transmit, display, perform, publish, license, create derivative works
              from, transfer or sell any information, software, products or services obtained from this website.
            </p>

            <h2 className="text-2xl font-semibold mb-4">4. Disclaimer</h2>
            <p className="mb-4">
              The information contained on this website is for general information purposes only. We make no
              representations or warranties of any kind, express or implied, about the completeness, accuracy,
              reliability, suitability or availability with respect to the website or the information, products,
              services, or related graphics contained on the website for any purpose.
            </p>

            <h2 className="text-2xl font-semibold mb-4">5. Limitation of Liability</h2>
            <p className="mb-4">
              In no event will we be liable for any loss or damage including without limitation, indirect or
              consequential loss or damage, or any loss or damage whatsoever arising from loss of data or profits
              arising out of, or in connection with, the use of this website.
            </p>
          </div>
        </div>
      </main>
    </>
  )
}

export default TermsPage
