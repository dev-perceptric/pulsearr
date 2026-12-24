import type { Metadata } from "next";
import { ExploreScreen } from "./ExploreScreen";

export const metadata: Metadata = { title: "Explore" };

export default function ExplorePage() {
  return <ExploreScreen />;
}
