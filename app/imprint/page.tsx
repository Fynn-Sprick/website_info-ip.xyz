import type { Metadata } from "next"
import { Header } from "@/components/header"

export const metadata: Metadata = {
  title: "Imprint - info-ip.xyz",
  description: "Imprint for info-ip.xyz",
  robots: {
    index: false,
    follow: false,
    noarchive: true,
    nosnippet: true,
  },
}

const ImprintPage = () => {
  return (
    <>
      <Header />
      <main className="min-h-screen bg-gray-900">
        <div className="container mx-auto py-12 px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-semibold text-white mb-6">Imprint</h1>

          <div className="bg-gray-800 rounded-lg shadow-md p-6 text-white">
            <h2 className="text-xl font-semibold mb-4">Company Information</h2>
            <p className="mb-2">Company Name: Nexora IT Solutions</p>
            <p className="mb-2">Address: Schuhstr. 21, 32657 Lemgo, Germany</p>
            <p className="mb-2">Contact: Fynn Sprick</p>
            <p className="mb-2">Email: info@info-ip.xyz</p>

            <h2 className="text-xl font-semibold mt-6 mb-4">Disclaimer</h2>
            <p className="mb-2">
              The contents of our pages have been created with the utmost care. However, we cannot guarantee the
              contents' accuracy, completeness or topicality.
            </p>

            <h2 className="text-xl font-semibold mt-6 mb-4">Responsible for Content</h2>
            <p className="mb-2">Fynn Sprick</p>
            <p className="mb-2">Schuhstr. 21</p>
            <p className="mb-2">32657 Lemgo</p>
            <p className="mb-2">Germany</p>
          </div>
        </div>
      </main>
    </>
  )
}

export default ImprintPage
