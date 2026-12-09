export interface SampleProjectRequest {
  id: string;
  label: string;
  category:
    | "Website Development"
    | "Mobile Application"
    | "E-Commerce"
    | "Branding & Design"
    | "Software Dashboard";
  summary: string;
  text: string;
}

export const SAMPLE_REQUESTS: readonly SampleProjectRequest[] = [
  {
    id: "sample-ecommerce",
    label: "E-Commerce Storefront",
    category: "E-Commerce",
    summary: "Short, partially specified retail request with ASAP deadline",
    text: "I need a modern e-commerce website with payment integration. It should be mobile-friendly and completed ASAP. I will provide the product images.",
  },
  {
    id: "sample-website",
    label: "B2B Marketing Website",
    category: "Website Development",
    summary: "Consultancy redesign with mixed confirmed pages and unclear scope",
    text: `Hi, we need to rebuild our accounting firm's public website before our annual partner summit on 15 January 2027.

Must-haves:
- Home page, Services page, Team page, and a Contact form that emails enquiries to our office inbox.
- Clean, trustworthy layout that works properly on phones and tablets.
- Do not include a client portal or blog in this phase.

We already have our logo and partner headshots ready. Copy for the Services page might be updated by our marketing intern next week, or maybe you can help tidy it up. Budget is flexible if the scope makes sense.`,
  },
  {
    id: "sample-mobile",
    label: "Habit & Booking Mobile App",
    category: "Mobile Application",
    summary: "Fitness studio request with conditional features and missing platform targets",
    text: `Looking for a mobile app for our Pilates studio members. Members should be able to view the weekly class schedule, reserve a spot, and cancel a booking up to 4 hours before class.

If time permits, push notifications for waitlists would be nice to have. No social feed or in-app chat needed. It needs to feel fast and intuitive, similar to Mindbody but simpler. Let me know how soon you can launch this.`,
  },
  {
    id: "sample-branding",
    label: "Brand Identity & Packaging",
    category: "Branding & Design",
    summary: "Non-software design brief testing domain-appropriate missing items",
    text: `We are launching an organic specialty coffee roastery called Cedar & Roast and need a complete brand identity refresh before we print bags next month.

Confirmed deliverables we need:
1. Primary and secondary wordmark logos in vector format
2. Color palette and typography guidelines
3. Print-ready label layouts for 250g and 1kg coffee bags

We do not need a website or photography right now. Our founder will supply the nutrition/origin text for the bags. Looking for an earthy, premium aesthetic. Budget is capped at $3,500.`,
  },
  {
    id: "sample-dashboard",
    label: "Logistics Operations Dashboard",
    category: "Software Dashboard",
    summary: "Internal B2B analytics portal with partial technical constraints",
    text: `We need an internal web dashboard for our warehouse dispatch team (around 25 daily users).

The dashboard must display daily shipment status pulled from our existing PostgreSQL database (read-only), filter orders by region and carrier, and export filtered tables to CSV. Role-based login with email and password is required so supervisors can edit carrier notes while staff only view records.

Needs to run cleanly on Chrome desktop browsers. Hosting preference and exact launch date are still under internal review. Please avoid heavy animations since warehouse PCs are older.`,
  },
] as const;
