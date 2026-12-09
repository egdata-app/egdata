import { createFileRoute } from "@tanstack/react-router";
import { Link } from "@/components/app/localized-link";
import { useTranslation } from "@/lib/paraglide-react";
import i18n from "@/lib/i18n";

export const Route = createFileRoute("/{-$locale}/privacy")({
  component: PrivacyPage,

  head: () => {
    return {
      meta: [
        {
          title: i18n.t("privacyPolicy.meta.title"),
        },
        {
          name: "description",
          content: i18n.t("privacyPolicy.meta.description"),
        },
      ],
    };
  },
});

function PrivacyPage() {
  const { t } = useTranslation();

  return (
    <main className="flex flex-col items-start justify-start w-full min-h-screen gap-4 mt-10">
      <div className="flex flex-col gap-4 max-w-4xl">
        <h1 className="text-6xl font-thin">{t("privacyPolicy.title")}</h1>
        <p className="mb-4">{t("privacyPolicy.intro")}</p>

        <h2 className="text-2xl font-bold mb-2">{t("privacyPolicy.cookiesTitle")}</h2>
        <p className="mb-2">{t("privacyPolicy.cookiesIntro")}</p>
        <ul className="list-disc list-inside space-y-2 mb-4">
          <li>{t("privacyPolicy.cookiesList.essential")}</li>
          <li>{t("privacyPolicy.cookiesList.localStorage")}</li>
        </ul>

        <h2 className="text-2xl font-bold mb-2">{t("privacyPolicy.accountsTitle")}</h2>
        <p className="mb-4">{t("privacyPolicy.accountsBody")}</p>

        <h2 className="text-2xl font-bold mb-2">{t("privacyPolicy.analyticsTitle")}</h2>
        <p className="mb-2">{t("privacyPolicy.analyticsIntro")}</p>
        <ul className="list-disc list-inside space-y-2 mb-4">
          <li>{t("privacyPolicy.analyticsList.selfHosted")}</li>
          <li>{t("privacyPolicy.analyticsList.optionalThirdParty")}</li>
        </ul>

        <section id="affiliate-links" className="scroll-mt-24 flex flex-col gap-2">
          <h2 className="text-2xl font-bold mb-2">{t("privacyPolicy.affiliateTitle")}</h2>
          <p className="mb-2">{t("privacyPolicy.affiliateIntro")}</p>
          <ul className="list-disc list-inside space-y-2 mb-4">
            <li>{t("privacyPolicy.affiliateList.disclosure")}</li>
            <li>{t("privacyPolicy.affiliateList.noThirdPartyScripts")}</li>
            <li>{t("privacyPolicy.affiliateList.merchantDisclaimer")}</li>
            <li>{t("privacyPolicy.affiliateList.launchers")}</li>
          </ul>
        </section>

        <h2 className="text-2xl font-bold mb-2">{t("privacyPolicy.rightsTitle")}</h2>
        <p className="mb-4">{t("privacyPolicy.rightsBody")}</p>

        <h2 className="text-2xl font-bold mb-2">{t("privacyPolicy.contactTitle")}</h2>
        <p className="mb-2">
          {t("privacyPolicy.contactBody")}{" "}
          <a className="text-blue-500 hover:underline" href="mailto:contact@egdata.app">
            contact@egdata.app
          </a>
          .
        </p>
        <p className="mb-4">
          {t("privacyPolicy.fairUseLinkIntro")}{" "}
          <Link to="/{-$locale}/about" className="text-blue-500 hover:underline">
            {t("privacyPolicy.aboutLinkLabel")}
          </Link>{" "}
          &amp;{" "}
          <Link to="/{-$locale}/fair-use" className="text-blue-500 hover:underline">
            {t("privacyPolicy.fairUseLinkLabel")}
          </Link>
          .
        </p>
      </div>
    </main>
  );
}
