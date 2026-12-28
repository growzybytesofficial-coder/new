import { useStoreContact } from '../context/StoreContentContext.jsx'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  Headphones,
  Mail,
  Phone,
  ShieldCheck,
  Store,
  Target,
  Users,
} from 'lucide-react'
import aboutOwner from '../assets/about-owner.jpg'
import Logo from '../components/Logo'

const businessHighlights = [
  {
    title: 'Trusted Product Focus',
    text: 'IT SAATHI focuses on practical IT, CCTV, networking and accessory requirements for everyday buyers and businesses.',
    icon: ShieldCheck,
  },
  {
    title: 'Customer Support',
    text: 'Clear communication, helpful guidance and smooth assistance before and after product inquiries.',
    icon: Headphones,
  },
  {
    title: 'Retail & Business Friendly',
    text: 'Suitable for direct customers, resellers, offices, technicians and bulk product requirements.',
    icon: Users,
  },
]

const ownerPoints = (contact) => [
  {
    label: 'Owner & Founder',
    value: 'Adarsh Jain',
    icon: BadgeCheck,
  },
  {
    label: 'Email',
    value: contact.email,
    icon: Mail,
  },
  {
    label: 'Phone',
    value: contact.phone,
    icon: Phone,
  },
  {
    label: 'Business Type',
    value: 'Ecommerce IT & accessory solutions',
    icon: BriefcaseBusiness,
  },
]

const coreValues = [
  {
    title: 'Quality Supply',
    text: 'Focused on dependable and useful products for practical IT, CCTV and networking requirements.',
    icon: Store,
  },
  {
    title: 'Long-Term Trust',
    text: 'The business approach is built around repeat customers, transparent communication and better service.',
    icon: Target,
  },
  {
    title: 'Helpful Guidance',
    text: 'Customers receive better clarity for product selection, order-related queries and technical needs.',
    icon: Headphones,
  },
]

const businessMilestones = [
  'Professional ecommerce-focused digital storefront',
  'Structured category and product discovery flow',
  'Business-ready design for retail and reseller customers',
  'Future-ready foundation for backend and admin panel integration',
]

export default function About() {
  const contact = useStoreContact()

  return (
    <>
      {/* Hero About Section */}
      <section className="relative overflow-hidden section-gap">
        <div className="absolute inset-0 bg-gradient-to-br from-red-50 via-white to-slate-100" />
        <div className="absolute left-0 top-12 h-64 w-64 rounded-full bg-red-100/60 blur-3xl" />
        <div className="absolute right-0 top-24 h-72 w-72 rounded-full bg-orange-100/50 blur-3xl" />

        <div className="container-main relative grid items-center gap-10 lg:grid-cols-[1.02fr_0.98fr]">
          <div>
            <div className="mb-4 inline-block">
              <Logo variant="horizontal" size="md" />
            </div>

            <h1 className="mt-2 max-w-3xl text-4xl font-black leading-tight sm:text-5xl lg:text-6xl">
              About IT SAATHI and its Founder, Adarsh Jain
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg">
              IT SAATHI is positioned as a trusted destination for IT,
              CCTV, networking and utility accessories with a cleaner, stronger
              and business-friendly digital storefront.
            </p>

            <p className="mt-4 max-w-2xl text-base leading-7 text-slate-600">
              Adarsh Jain is highlighted as the proprietor & founder with an emphasis on
              dependable service, honest communication, quality-focused supply
              and long-term customer trust.
            </p>

            <p className="mt-4 max-w-2xl text-base leading-7 text-slate-600">
              This About page creates a more personal brand experience by
              presenting the business identity, owner profile and core values
              behind IT SAATHI.
            </p>

            <div className="mt-8 flex flex-col gap-4 sm:flex-row">
              <Link to="/shop" className="btn-primary">
                Explore Products
                <ArrowRight className="ml-2" size={18} />
              </Link>

              <Link to="/contact" className="btn-secondary">
                Contact Now
              </Link>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-2">
              {ownerPoints(contact).map((item) => {
                const Icon = item.icon

                return (
                  <div
                    key={item.label}
                    className="card-shell group p-5 transition duration-300 hover:-translate-y-1"
                  >
                    <div className="mb-4 inline-flex rounded-2xl bg-red-50 p-3 text-red-700 transition group-hover:bg-red-100">
                      <Icon size={20} />
                    </div>

                    <h3 className="text-lg font-bold text-slate-900">
                      {item.label}
                    </h3>

                    <p className="mt-2 break-all text-sm leading-7 text-slate-600 sm:text-base">
                      {item.value}
                    </p>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="card-shell overflow-hidden p-3 shadow-xl">
            <div className="relative overflow-hidden rounded-[24px] group">
              <img
                src={contact.settings.founderPhotoUrl || aboutOwner}
                alt="Adarsh Jain, founder & owner of IT SAATHI"
                referrerPolicy="no-referrer"
                className="h-full min-h-[440px] w-full rounded-[24px] object-cover object-top sm:min-h-[540px] transition-transform duration-700 group-hover:scale-105"
              />

              {/* Verified Badge */}
              <div className="absolute top-4 right-4 inline-flex items-center gap-1.5 rounded-full bg-white/90 backdrop-blur-md px-3 py-1.5 text-xs font-bold text-slate-900 border border-slate-200 shadow-md z-10">
                <BadgeCheck size={14} className="text-emerald-600" />
                <span>Verified Founder</span>
              </div>

              {/* Bottom Glass Card Overlay */}
              <div className="absolute inset-x-4 bottom-4 rounded-[22px] border border-slate-200/90 bg-white/95 p-5 text-slate-900 backdrop-blur-md shadow-xl">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wider text-red-700">
                    Proprietor & Founder
                  </p>
                  <span className="text-[11px] font-mono text-slate-500">
                    IT SAATHI Hardware Solutions
                  </span>
                </div>

                <h2 className="mt-1.5 text-2xl font-black tracking-tight text-slate-900">Adarsh Jain</h2>

                <p className="mt-2 text-xs sm:text-sm leading-relaxed text-slate-600">
                  Leading IT SAATHI with a commitment to high-grade CCTV accessories, certified networking hardware, transparent pricing, and 24/7 technical support for installers and enterprises across India.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Business Highlights */}
      <section className="section-gap bg-white">
        <div className="container-main">
          <div className="mb-10 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <span className="eyebrow">Business Highlights</span>

              <h2 className="mt-4 text-3xl font-black sm:text-4xl">
                What IT SAATHI stands for
              </h2>
            </div>

            <p className="max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">
              The aim is not only to sell products, but also to create a
              clearer buying journey, better support experience and stronger
              long-term business trust.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {businessHighlights.map((item) => {
              const Icon = item.icon

              return (
                <div
                  key={item.title}
                  className="card-shell group p-6 transition duration-300 hover:-translate-y-1"
                >
                  <div className="mb-5 inline-flex rounded-2xl bg-red-50 p-4 text-red-700 transition group-hover:bg-red-100">
                    <Icon size={26} />
                  </div>

                  <h3 className="text-xl font-bold text-slate-900">
                    {item.title}
                  </h3>

                  <p className="mt-3 leading-7 text-slate-600">{item.text}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Vision And Values */}
      <section className="section-gap">
        <div className="container-main grid gap-8 lg:grid-cols-[0.95fr_1.05fr]">
          <div className="card-shell p-6 sm:p-8">
            <span className="eyebrow">Owner Vision</span>

            <h2 className="mt-4 text-3xl font-black sm:text-4xl">
              Personal service with stronger business trust
            </h2>

            <p className="mt-5 text-base leading-7 text-slate-600">
              Adarsh Jain is presented not just as a name, but as the person
              behind the business identity. This helps buyers feel more
              confident before making product inquiries or placing orders.
            </p>

            <p className="mt-4 text-base leading-7 text-slate-600">
              In IT and accessory businesses, trust matters as much as price.
              A transparent About page helps customers understand the business
              intent, values and quality commitment.
            </p>

            <div className="mt-6 grid gap-4">
              {businessMilestones.map((item) => (
                <div
                  key={item}
                  className="flex items-start gap-3 rounded-2xl bg-slate-50 p-4"
                >
                  <span className="mt-1 inline-flex rounded-full bg-red-100 p-1 text-red-700">
                    <BadgeCheck size={16} />
                  </span>

                  <p className="text-sm leading-7 text-slate-700">{item}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="card-shell p-6 sm:p-8">
            <span className="eyebrow">Core Values</span>

            <h2 className="mt-4 text-3xl font-black sm:text-4xl">
              Values that shape the business
            </h2>

            <div className="mt-6 grid gap-4">
              {coreValues.map((item) => {
                const Icon = item.icon

                return (
                  <div
                    key={item.title}
                    className="rounded-2xl bg-slate-50 p-5 transition duration-300 hover:bg-red-50/60"
                  >
                    <div className="mb-4 inline-flex rounded-2xl bg-white p-3 text-red-700 shadow-sm">
                      <Icon size={20} />
                    </div>

                    <h3 className="text-lg font-bold text-slate-900">
                      {item.title}
                    </h3>

                    <p className="mt-2 text-sm leading-7 text-slate-600 sm:text-base">
                      {item.text}
                    </p>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="section-gap bg-white">
        <div className="container-main">
          <div className="rounded-[32px] bg-gradient-to-r from-slate-950 via-red-800 to-red-600 px-6 py-10 text-white sm:px-10">
            <div className="grid items-center gap-6 lg:grid-cols-[1.15fr_0.85fr]">
              <div>
                <span className="text-sm font-semibold uppercase tracking-wider text-white/70">
                  Let’s Connect
                </span>

                <h2 className="mt-4 text-3xl font-black sm:text-4xl">
                  Get practical IT and CCTV product support
                </h2>

                <p className="mt-4 max-w-2xl leading-7 text-white/85">
                  Whether you need CCTV accessories, networking products,
                  cables, power items or office-use IT essentials, IT SAATHI
                  is ready to help you find the right option.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 lg:justify-items-end">
                <a
                  href={contact.tel}
                  className="inline-flex items-center justify-center rounded-full bg-white px-6 py-3 text-sm font-semibold text-red-700 transition hover:bg-slate-100"
                >
                  Call {contact.phone}
                </a>

                <a
                  href={contact.mail}
                  className="inline-flex items-center justify-center rounded-full border border-white/25 bg-white/10 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/15"
                >
                  Email Support
                </a>
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <ShieldCheck size={14} className="text-slate-400" />
              <span>Official IT SAATHI Enterprise Identity</span>
            </div>
          </div>
        </div>
      </section>

    </>
  )
}
