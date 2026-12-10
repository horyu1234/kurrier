# Kurrier

``` text
 _  __               _
| |/ /   _ _ __ _ __(_) ___ _ __
| ' / | | | '__| '__| |/ _ \ '__|
| . \ |_| | |  | |  | |  __/ |
|_|\_\__,_|_|  |_|  |_|\___|_|
```

## 이 저장소에 대하여

이 저장소는 오픈소스 프로젝트 [Kurrier](https://github.com/kurrier-org/kurrier)를
바탕으로 **한국어 사용자가 쓰기 편하게 수정한 별도 프로젝트**입니다.
원본 Kurrier 프로젝트나 그 개발사(Beta Lab Ventures, Inc.)의 공식 배포판이
아니며, 원본 프로젝트와 관계없이 따로 관리됩니다.

원본과 달라진 주요 내용은 다음과 같습니다.

-   **한국어 지원** --- 한국어 번역을 완성하고, 코드에 직접 들어 있던 UI
    문구도 번역할 수 있게 바꿨습니다.
-   **메일 사용성 개선** --- 전체 화면 메일 쓰기, 전체 답장, 참조·숨은참조
    삭제, 메일 본문 중심의 읽기 화면, 목록 페이지 이동과 선택 개선 등
-   **발송 기능** --- 별칭(alias) 주소로 답장, 일반 SMTP 계정의 발송 전용
    주소, 수신자별 개별 주소 처리
-   **보안 업데이트** --- Next.js, AWS SDK 등 취약점이 알려진 의존성 업데이트

### 라이선스와 소스 코드 공개

이 프로젝트는 원본 Kurrier와 같은 **GNU Affero General Public License v3.0
이상(AGPL-3.0-or-later)** 을 따릅니다. AGPL에 따라 수정한 부분을 포함한
**전체 소스 코드를 이 저장소
([github.com/horyu1234/kurrier](https://github.com/horyu1234/kurrier))에
공개**합니다. 네트워크를 통해 이 프로젝트를 사용하는 사용자도 이 저장소에서
언제든지 전체 소스 코드를 받을 수 있습니다.

원본의 저작권 표시(Copyright (C) 2025 Beta Lab Ventures, Inc.)는 그대로
유지되며, 라이선스 전문은 [LICENSE](LICENSE) 파일에서 확인할 수 있습니다.

> 아래는 원본 Kurrier 프로젝트의 소개(영문)입니다. 문서, 호스팅 서비스, 후원
> 링크는 원본 프로젝트의 것입니다.

------------------------------------------------------------------------

### Open-source communication infrastructure, under your control.

Kurrier is a modern, self-hosted workspace for **email, calendars,
contacts and storage**.

Connect the providers and infrastructure you already use while Kurrier
gives you a unified web interface built around open standards.

> If Kurrier is useful to you, please consider ⭐ starring the repository and sharing it with others who care about open, self-hosted infrastructure. Word of mouth and GitHub stars help the project grow, attract contributors, and accelerate development.

**[Documentation](https://www.kurrier.org/docs)** ·
**[Contributing](https://www.kurrier.org/docs/contributing)** ·
**[Website](https://www.kurrier.org)**




### ✉️ Prefer a hosted solution?

Don't want to self-host? [**Kurrier Mail**](https://www.kurriermail.com) offers managed email hosting, shared inboxes, team collaboration, and SMTP/IMAP access from your favorite email clients.

**[Explore Kurrier Mail →](https://www.kurriermail.com)**

------------------------------------------------------------------------

## What is Kurrier?

Kurrier brings the core tools of a modern communication workspace
together without requiring you to hand control of your data to another
platform.

-   **Email** --- IMAP, SMTP, Amazon SES, SendGrid, Mailgun and Postmark
-   **Calendars** --- CalDAV with synchronization across compatible
    devices and applications
-   **Contacts** --- CardDAV address books and synchronization
-   **Storage** --- integrated WebDAV/S3-backed file storage
-   **Authentication** --- local authentication, Google and
    standards-based OIDC/SSO
-   **Management API** --- programmatic provisioning and integration
    with external systems

Kurrier is designed to work with existing infrastructure rather than
replace it. Bring your mail provider, object storage and identity
provider, and run the application on infrastructure you control.

## Built on open standards

Kurrier uses established protocols wherever possible:

`IMAP` · `SMTP` · `CalDAV` · `CardDAV` · `WebDAV` · `OIDC` · `JMAP`

This keeps Kurrier interoperable with existing servers, providers,
desktop clients and mobile applications without locking your data into a
proprietary ecosystem.

## Self-hosted

Kurrier is designed to be deployed on your own infrastructure and
includes Docker-based deployment support.

Configuration, installation requirements, provider setup,
authentication, APIs and deployment instructions are maintained in the
documentation.

### [Read the documentation →](https://www.kurrier.org/docs)

------------------------------------------------------------------------

## Contributing

Kurrier is open source and contributions are welcome --- from bug
reports and documentation improvements to new providers and features.

Please read the **[Contributing
Guide](https://www.kurrier.org/docs/contributing)** before opening a
pull request.

If Kurrier is useful to you, ⭐ **starring the repository** is one of
the easiest ways to support the project and help others discover it.

## Support the project

Kurrier is independently developed and maintained.

**[Support Kurrier
development](https://buy.stripe.com/dRmfZje75d4OaGG8ux3Nm00)**


---

**Kurrier**

Open source. Self-hosted. Built on open standards.
