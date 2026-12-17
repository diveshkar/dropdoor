import { registerDonor } from "@/app/actions";
import { RegisterExperience } from "@/components/register-experience";

export default function Home() {
  return (
    <RegisterExperience
      action={registerDonor}
      healthText={<>I&rsquo;m in good health and weigh at least 50&nbsp;kg.</>}
      consentText={
        <>
          I agree that coordinators in Trincomalee can keep my details and contact me when my blood group is needed. I
          can ask to be removed at any time.
        </>
      }
    />
  );
}
