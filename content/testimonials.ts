export interface Testimonial {
  quote: string;        // the person's own words, unedited apart from trimming
  name: string;
  role?: string;        // e.g. "Owner" or "Student"
  business?: string;    // e.g. "a bakery in Faisalabad"
  consent: true;        // you must have the person's permission to publish this
}

// Add REAL testimonials only, with permission. Nothing is shown on the site while this list is empty.
// Example shape (do not publish invented quotes):
//   { quote: "…", name: "…", role: "…", business: "…", consent: true },
export const testimonials: Testimonial[] = [];
