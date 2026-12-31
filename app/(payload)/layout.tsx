// Based on the layout Payload generates, with the stylesheet of payload-theme and the font of the
// website added (see cms/theme.ts).
import config from "@payload-config";
import "@payloadcms/next/css";
import "payload-theme/styles.css";
import "./styles/payload-fixes.css";
import "./styles/components.css";
import "./styles/opening-times.css";
import "./styles/start-page.css";
import "./styles/translations.css";
import type { ServerFunctionClient } from "payload";
import { handleServerFunctions, RootLayout } from "@payloadcms/next/layouts";
import { Inter } from "next/font/google";
import React from "react";

import { importMap } from "./admin/importMap.js";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

type Args = {
  children: React.ReactNode;
};

const serverFunction: ServerFunctionClient = async function (args) {
  "use server";
  return handleServerFunctions({
    ...args,
    config,
    importMap,
  });
};

const Layout = ({ children }: Args) => (
  <RootLayout
    config={config}
    htmlProps={{ className: inter.variable }}
    importMap={importMap}
    serverFunction={serverFunction}
  >
    {children}
  </RootLayout>
);

export default Layout;
