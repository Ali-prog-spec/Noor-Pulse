"use client";
import { createContext, useContext } from "react";
import { makeT, type Locale, type TFn } from "@/lib/i18n";

export const LocaleContext = createContext<{ locale: Locale; t: TFn }>({ locale: "en", t: makeT("en") });
export const useT = (): TFn => useContext(LocaleContext).t;
export const useLocale = (): Locale => useContext(LocaleContext).locale;
