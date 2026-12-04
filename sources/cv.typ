// Curriculum Vitae — Juan Pedro Domínguez Berdún
// Compiles to both PDF (docs/cv.pdf) and HTML (html/cv.html)

#let accent = rgb("#1e3a8a")
#let text-main = rgb("#1f2937")
#let text-muted = rgb("#4b5563")
#let border-color = rgb("#d1d5db")
#let bg-subtle = rgb("#f9fafb")

#set document(
  title: "Juan Pedro Domínguez Berdún — Curriculum Vitae",
  author: "Juan Pedro Domínguez Berdún",
)

#set page(
  paper: "a4",
  margin: (top: 18mm, bottom: 18mm, left: 18mm, right: 18mm),
  footer: context {
    if target() == "paged" {
      set text(size: 8.5pt, fill: text-muted)
      line(length: 100%, stroke: 0.5pt + border-color)
      v(4pt)
      grid(
        columns: (1fr, auto),
        [Juan Pedro Domínguez Berdún — Curriculum Vitae],
        [Page #counter(page).display() of #counter(page).final().first()],
      )
    }
  },
)

#set text(
  font: ("Segoe UI", "Liberation Sans", "DejaVu Sans", "Arial"),
  size: 9.8pt,
  fill: text-main,
  lang: "en",
)

#set par(leading: 0.65em, spacing: 0.9em)

#show heading.where(level: 1): set text(size: 20pt, weight: "bold", fill: text-main)
#show heading.where(level: 1): set block(below: 4pt)

#show heading.where(level: 2): it => context {
  if target() == "paged" {
    v(8pt)
    text(size: 11pt, weight: "bold", fill: text-main, tracking: 0.5pt, upper(it.body))
    v(2pt)
    line(length: 100%, stroke: 0.75pt + border-color)
    v(4pt)
  } else {
    it
  }
}

#let role(title, company, dates, location: none, bullets) = {
  block(breakable: false)[
    #context {
      if target() == "paged" {
        grid(
          columns: (1fr, auto),
          [*#title* — #text(fill: accent, weight: "bold")[#company]],
          text(size: 9.2pt, fill: text-muted, weight: "semibold")[#dates],
        )
      } else {
        [*#title* — #text(fill: accent, weight: "bold")[#company] (#dates)]
      }
    }
    #if location != none {
      v(1pt)
      text(size: 9pt, fill: text-muted)[#location]
    }
    #v(2pt)
    #list(indent: 4pt, body-indent: 6pt, ..bullets)
  ]
  v(6pt)
}

// HTML stylesheet & back navigation
#context {
  if target() == "html" {
    html.elem("link", attrs: (rel: "stylesheet", href: "../assets/style.css"))
    html.elem("nav", attrs: (class: "top-nav"), [
      #link("../index.html")[← Back to Portfolio]
      #text(" · ")
      #link("projects.html")[AI Infra & MLOps Portfolio]
      #text(" · ")
      #link("studies.html")[AI Infra Studies & Benchmarks]
    ])
  }
}

// Header
= JUAN PEDRO DOMÍNGUEZ BERDÚN
#v(2pt)
#text(size: 11.5pt, weight: "bold", fill: accent)[Senior DevOps Engineer]
#v(3pt)
#text(size: 9.2pt, fill: text-muted)[
  Calle Luis Braille 5, Málaga, Spain (Remote) |
  #link("mailto:juanpe.domber@gmail.com")[juanpe.domber\@gmail.com] |
  #link("tel:+34629135428")[+34 629 13 54 28]
]
#v(4pt)
#context {
  if target() == "paged" {
    line(length: 100%, stroke: 1.5pt + text-main)
  } else {
    html.elem("hr")
  }
}

// About Me
== About Me
DevOps Engineer working in infrastructure teams since 2017, moving from on-premises setups to cloud-native platforms. Day-to-day focus on Kubernetes, AWS, Terraform, GitOps (Flux CD, ArgoCD), observability (Prometheus, Grafana, Mimir), and 100% Linux environments. I enjoy automating repetitive work so development teams can focus on building software. Currently studying AI Infrastructure and MLOps on the side, with the long-term goal of growing into a Platform Architect role.

// Professional Experience
== Professional Experience

#role(
  "Senior DevOps Engineer",
  "Plytix",
  "Jan 2025 – Present",
  location: "Málaga, Spain · Remote",
  (
    [Managing production infrastructure on AWS and Kubernetes in a 100% Linux environment.],
    [Handling GitOps deployments with Flux CD for Python-based backend services and serverless workloads on AWS Lambda.],
    [Maintaining and scaling the monitoring stack with Prometheus, Grafana, and Mimir.],
    [Automating daily infrastructure tasks and tooling with Python and Bash scripting.],
  ),
)

#role(
  "DevOps Engineer",
  "Ciklum (Novafori)",
  "Mar 2022 – Dec 2024",
  location: "Remote",
  (
    [Provisioned AWS infrastructure (ECS, API Gateway, CloudFront, CloudWatch, Lambda) with Terraform, Terragrunt, and Serverless Framework.],
    [Monitored services and EC2 instances with Prometheus, Grafana, and Zabbix.],
    [Wrote CI/CD pipeline jobs and internal DevOps scripts in Python, PowerShell, and C\#.],
    [Migrated workloads from on-premises and Azure to AWS, and moved legacy Elastic Beanstalk / ASP.NET apps to ECS and Serverless while planning EKS/AKS adoption.],
    [Supported and mentored teammates on infrastructure changes, security standards, and certifications.],
  ),
)

#role(
  "DevOps Engineer",
  "Technest – Fortris",
  "Dec 2020 – Mar 2022",
  location: "Remote",
  (
    [Built and deployed services with GitLab CI/CD on Docker Swarm, and planned the migration to hybrid-cloud Kubernetes (AWS and Azure).],
    [Managed IaC with Terraform, configured Swarm nodes with Ansible, and automated operations with Python scripts.],
  ),
)

#role(
  "Middle DevOps Engineer",
  "Ciklum (Dacadoo & Perfect Channel)",
  "Jan 2020 – Dec 2020",
  location: "Málaga / Remote",
  (
    [Deployed and supported apps on managed Kubernetes (Azure & AWS) via GitLab CI/CD and Terraform for Dacadoo (Apr–Dec 2020), and maintained Terraform IaC for Perfect Channel (Jan–Apr 2020).],
    [Worked with the DevOps Lead to migrate internal ops scripts to Azure Functions and API Management.],
  ),
)

#role(
  "DevOps Engineer",
  "Verisk – Specialty Business Solutions",
  "Jul 2017 – Dec 2019",
  (
    [Deployed applications to AWS (EC2, S3) using Azure DevOps, GitLab, Terraform, Chef, and Octopus Deploy.],
    [Built automated delivery pipelines and was the main developer of a C\# deployment tool for on-premises customer datacenters.],
  ),
)

// Technical Skills
== Technical Skills

#table(
  columns: (30%, 70%),
  stroke: (x: none, y: 0.5pt + border-color),
  inset: (x: 6pt, y: 6pt),
  fill: (_, row) => if row == 0 { bg-subtle } else { none },
  table.header(
    [*Domain*],
    [*Technologies & Tools*],
  ),
  [*Orchestration & GitOps*], [Kubernetes (EKS, AKS, Managed K8s), Flux CD, ArgoCD, Helm, Docker, Docker Swarm, AWS ECS],
  [*Cloud & Serverless*], [AWS (Lambda, API Gateway, CloudFront, CloudWatch, EC2, S3, Elastic Beanstalk), Azure (Functions, API Management), GCP, Serverless Framework],
  [*IaC & Configuration*], [Terraform, Terragrunt, Ansible, Chef, Puppet],
  [*Observability*], [Prometheus, Grafana, Mimir, Datadog, ELK Stack, Zabbix],
  [*Scripting & Languages*], [Python, Bash, PowerShell (scripting & automation); C\#, Java, C++, JavaScript],
  [*CI/CD & Source Control*], [GitLab CI/CD, Azure DevOps, Bamboo, Octopus Deploy, Git],
  [*OS, Data & Messaging*], [Linux (100% current production), Windows, PostgreSQL, MS SQL, MongoDB, RabbitMQ],
)

// Education & Continuous Training
== Education & Continuous Training

*AI Infrastructure & MLOps — Continuous Training (Ongoing)* \
Self-directed study program: #link("https://theunixroot.github.io/AI-infra-study")[theunixroot.github.io/AI-infra-study]

#v(4pt)
*B.Sc. in Computer Science — University of Málaga* \
2014 – 2018 · 8.5/10 average with 11 merits

#v(4pt)
*Technical Courses (Udemy)* \
Mastering GitOps with ArgoCD · ArgoCD Essential Guide for End Users with Practice · Terraform Associate (2020) · AWS Lambda and Serverless Framework · AWS Serverless APIs and Apps · Puppet for Beginners

// Core Competencies
== Core Competencies
Leadership · Proactivity · Problem Solving · Curiosity & Continuous Learning · Team Collaboration · Time Management · Flexibility · Social Skills
