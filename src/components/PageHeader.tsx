import { BusinessLogo } from "./BusinessLogo";
import type { ReactNode } from "react";
import { CalculatorButton } from "./Calculator";
import { LanguageToggle } from "./ui/LanguageToggle";
import { NotificationButton } from "./NotificationButton";
import { useLanguage } from "../hooks/useLanguage";
import { businessDate } from "../lib/business";
export function PageHeader({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  const { language } = useLanguage();
  const date = new Date(businessDate() + "T12:00:00");
  return (
    <header className="page-bar">
      <BusinessLogo className="mobile-logo" />
      <h1 title={title}>{title}</h1>
      <time dateTime={businessDate()}>
        {date.toLocaleDateString(language === "en" ? "en-GB" : language, {
          weekday: "short",
          day: "numeric",
          month: "short",
          year: "numeric",
        })}
      </time>
      {children}
      <CalculatorButton />
      <LanguageToggle />
      <NotificationButton />
    </header>
  );
}
