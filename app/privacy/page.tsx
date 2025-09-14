import type { Metadata } from "next"
import { Header } from "@/components/header"

export const metadata: Metadata = {
  title: "Privacy Policy - info-ip.xyz",
  description: "Privacy policy for info-ip.xyz",
  robots: {
    index: false,
    follow: false,
    noarchive: true,
    nosnippet: true,
  },
}

const PrivacyPage = () => {
  return (
    <>
      <Header />
      <main className="min-h-screen bg-gray-900">
        <div className="container mx-auto py-12 px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-semibold text-white mb-6">Privacy Policy</h1>

          <div className="bg-gray-800 rounded-lg shadow-md p-6 text-white">
            <h2 className="text-2xl font-semibold mb-4">Information We Collect</h2>
            <p className="mb-4">
              We collect information that you provide directly to us, such as when you create an account, update your
              profile, or contact us. This information may include your name, email address, and any other information
              you choose to provide.
            </p>

            <h2 className="text-2xl font-semibold mb-4">How We Use Your Information</h2>
            <p className="mb-4">
              We use your information to provide, maintain, and improve our services, to develop new features, and to
              protect our users. We may also use your information to communicate with you, such as to send you updates,
              newsletters, or promotional materials.
            </p>

            <h2 className="text-2xl font-semibold mb-4">Data Security</h2>
            <p className="mb-4">
              We take reasonable measures to protect your information from unauthorized access, use, or disclosure.
              However, no method of transmission over the internet, or method of electronic storage, is 100% secure.
            </p>

            <h2 className="text-2xl font-semibold mb-4">Changes to This Policy</h2>
            <p className="mb-4">
              We may update this privacy policy from time to time. We will notify you of any changes by posting the new
              policy on our website. You are advised to review this privacy policy periodically for any changes.
            </p>

            <h2 className="text-2xl font-semibold mb-4">Contact Us</h2>
            <p>
              If you have any questions about this privacy policy, please contact us at{" "}
              <a href="mailto:privacy@info-ip.xyz" className="text-blue-400 hover:underline">
                privacy@info-ip.xyz
              </a>
              .
            </p>
          </div>
        </div>
      </main>
    </>
  )
}

export default PrivacyPage
