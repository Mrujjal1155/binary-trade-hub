import { ReactNode } from "react";

interface Props {
  children: ReactNode;
}

export default function AnimatedRoutes({ children }: Props) {
  return <>{children}</>;
}
