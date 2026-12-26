import * as Yup from "yup";

export const ListingSchema = Yup.object().shape({
  title: Yup.string()
    .required("Title is required")
    .min(5, "Title must be at least 5 characters")
    .max(100, "Title must be at most 100 characters"),
  description: Yup.string()
    .required("Description is required")
    .min(20, "Description must be at least 20 characters")
    .max(2000, "Description must be at most 2000 characters"),
  pricePerDay: Yup.number()
    .required("Price is required")
    .positive("Price must be a positive number")
    .integer("Price must be a whole number")
    .max(100_000_000, "Price is unrealistically high")
    .typeError("Price must be a number"),
  location: Yup.string().required("Location is required"),
  category: Yup.string().required("Category is required"),
  images: Yup.mixed().required("At least one image is required"),
});
