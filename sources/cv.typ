// Curriculum Vitae — Juan Pedro Domínguez Berdún
// Compiles to both PDF (docs/cv.pdf) and HTML (html/cv.html)

#let accent = rgb("#1e3a8a")
#let text-main = rgb("#0f172a")
#let text-muted = rgb("#475569")
#let border-color = rgb("#cbd5e1")
#let bg-subtle = rgb("#f8fafc")

#set document(
  title: "Juan Pedro Domínguez Berdún — Curriculum Vitae",
  author: "Juan Pedro Domínguez Berdún",
)

#set page(
  paper: "a4",
  margin: (top: 15mm, bottom: 15mm, left: 16mm, right: 16mm),
  footer: context {
    if target() == "paged" {
      set text(size: 8.2pt, fill: text-muted)
      line(length: 100%, stroke: 0.5pt + border-color)
      v(3pt)
      grid(
        columns: (1fr, auto),
        [Juan Pedro Domínguez Berdún — AI Infrastructure & MLOps Engineer],
        [Page #counter(page).display() of #counter(page).final().first()],
      )
    }
  },
)

#set text(
  font: ("Segoe UI", "Liberation Sans", "DejaVu Sans", "Arial"),
  size: 9.3pt,
  fill: text-main,
  lang: "en",
)

#set par(leading: 0.58em, spacing: 0.78em)

#show heading.where(level: 1): set text(size: 18.5pt, weight: "bold", fill: text-main)
#show heading.where(level: 1): set block(below: 3pt)

#show heading.where(level: 2): it => context {
  if target() == "paged" {
    v(6pt)
    text(size: 10.2pt, weight: "bold", fill: text-main, tracking: 0.5pt, upper(it.body))
    v(2pt)
    line(length: 100%, stroke: 0.75pt + border-color)
    v(3pt)
  } else {
    it
  }
}

#let nav_link(href, label, is-active) = {
  let attrs = (
    class: if is-active { "nav-link active" } else { "nav-link" },
    href: href,
  )
  if is-active {
    attrs.insert("aria-current", "page")
  }
  html.elem("a", attrs: attrs, label)
}

#let role(title, company, dates, location: none, bullets) = context {
  if target() == "paged" {
    block(breakable: false)[
      #grid(
        columns: (1fr, auto),
        [*#title* — #text(fill: accent, weight: "bold")[#company]],
        text(size: 8.8pt, fill: text-muted, weight: "semibold")[#dates],
      )
      #if location != none {
        v(1pt)
        text(size: 8.6pt, fill: text-muted)[#location]
      }
      #v(2pt)
      #list(indent: 4pt, body-indent: 6pt, ..bullets)
    ]
    v(4pt)
  } else {
    html.elem("article", attrs: (class: "entry"), [
      #html.elem("div", attrs: (class: "entry-header"), [
        #html.elem("div", attrs: (class: "entry-title"), [
          *#title* — #html.elem("span", attrs: (class: "entry-company"), [#company])
        ])
        #html.elem("span", attrs: (class: "entry-date"), [#dates])
      ])
      #if location != none {
        html.elem("p", attrs: (class: "entry-location"), [#location])
      }
      #list(..bullets)
    ])
  }
}

#let html_table_wrap(body) = context {
  if target() == "html" {
    html.elem("div", attrs: (class: "table-wrap"), body)
  } else {
    body
  }
}

#let safe_link(url, label) = context {
  if target() == "paged" {
    box[#link(url)[#label]]
  } else {
    link(url)[#label]
  }
}

// HTML stylesheet & consistent navigation
#context {
  if target() == "html" {
    html.elem("link", attrs: (rel: "stylesheet", href: "../assets/style.css"))
    html.elem("nav", attrs: (class: "top-nav", "aria-label": "Primary"), [
      #html.elem("div", attrs: (class: "nav-links"), [
        #nav_link("../index.html", [Home], false)
        #nav_link("cv.html", [CV], true)
        #nav_link("projects.html", [Projects], false)
        #nav_link("studies.html", [Studies], false)
        #nav_link("../articles/", [Articles], false)
        #nav_link("../blog/", [Blog], false)
      ])
      #html.elem("div", attrs: (class: "nav-actions"), [
        #html.elem("button", attrs: (
          type: "button",
          class: "theme-toggle",
          "data-theme-toggle": "",
          "aria-label": "Toggle color theme",
        ), [Dark])
        #html.elem("a", attrs: (class: "btn-pdf", href: "../docs/cv.pdf", download: ""), [Download PDF])
      ])
    ])
  }
}

// Document Header
#context {
  if target() == "paged" [
    = JUAN PEDRO DOMÍNGUEZ BERDÚN
    #v(2pt)
    #text(size: 11pt, weight: "bold", fill: accent)[AI Infrastructure & MLOps Engineer · Senior DevOps & Cloud Platform]
    #v(2pt)
    #block(spacing: 2pt)[
      #text(size: 8.8pt, fill: text-muted)[
        Málaga, Spain (Remote · EU) |
        #safe_link("mailto:juanpe.domber@theunixroot.dev", [juanpe.domber\@theunixroot.dev]) |
        #safe_link("tel:+34629135428", [+34 629 13 54 28])
      ]
    ]
    #block(spacing: 3pt)[
      #text(size: 8.8pt, fill: text-muted)[
        #safe_link("https://www.linkedin.com/in/juanpedomber", [linkedin.com/in/juanpedomber]) |
        #safe_link("https://github.com/TheUnixRoot", [github.com/TheUnixRoot]) |
        #safe_link("https://huggingface.co/Theunixroot", [huggingface.co/Theunixroot])
      ]
    ]
    #line(length: 100%, stroke: 1.4pt + text-main)
  ] else {
    html.elem("header", attrs: (class: "doc-header"), [
      = JUAN PEDRO DOMÍNGUEZ BERDÚN
      #html.elem("p", attrs: (class: "subtitle"), [AI Infrastructure & MLOps Engineer · Senior DevOps & Cloud Platform])
      #html.elem("p", attrs: (class: "meta"), [
        Málaga, Spain (Remote · EU) ·
        #link("mailto:juanpe.domber@theunixroot.dev")[juanpe.domber\@theunixroot.dev] ·
        #link("https://www.linkedin.com/in/juanpedomber")[LinkedIn] ·
        #link("https://github.com/TheUnixRoot")[GitHub] ·
        #link("https://huggingface.co/Theunixroot")[Hugging Face]
      ])
    ])
  }
}

// About Me
== About Me
Cloud-native infrastructure and platform engineer with 9+ years designing, automating, and operating production systems (Kubernetes, AWS, Terraform, GitOps, observability, 100% Linux) — now applied directly to *AI Infrastructure & MLOps*, bridging multi-tenant Kubernetes serving down to CUDA kernels and sub-2-bit model compression.

// Selected AI Infrastructure Systems
== Selected AI Infrastructure Systems
- *CUDA & Sub-2-Bit Kernel Optimization (`llama.cpp` · Pascal `sm_61`)*: Achieved *+53.4% CUDA decode throughput* (`49.25 tok/s`, `67.82 tok/s` with MTP) on `PQ2_0 + Q8_1 __dp4a` kernels validated through an automated hardware-in-the-loop benchmark harness (#safe_link("https://github.com/TheUnixRoot/llama.cpp", [github.com/TheUnixRoot/llama.cpp]) · #context { if target() == "html" { link("projects.html")[Portfolio] } else { safe_link("https://theunixroot.dev/html/projects.html", [Portfolio]) } }).
- *MoE Weight Surgery & Sub-2-Bit Quantization (`Qwen4-9B-A3B` · `Qwen3.5-4B`)*: Compressed `Qwen4-35B-A3B` (`256 -> 48` experts/layer) to `9.0B` (`5.23 GiB` `Q4_K_M`, PPL `20.77 -> 10.30`) with H100 Level-1 healing (#safe_link("https://huggingface.co/Theunixroot/Qwen4-9B-A3B", [Qwen4-9B-A3B])), and shipped `KL-QAT PQ2_0` / mixed-precision 2-bit GGUFs (`1093–1448 MiB` weights fitting `2 GB` VRAM at `21.85–27.85 tok/s`: #safe_link("https://huggingface.co/Theunixroot/Qwen3.5-4B-KLQAT-PQ2_0", [Hugging Face])).
- *Multi-Domain MoE Gateway & FinOps Agentic Infra*: Built and operate an OpenAI-compatible Cloudflare Worker gateway (#safe_link("https://moe.theunixroot.dev/", [moe.theunixroot.dev])) with zero-retention PII redaction, `4 ms` Workers AI failover, and scale-to-zero Modal `1× L4` `vLLM` multi-LoRA serving (`Qwen3.5-4B` `FP8`, `1.12 s` server-side / `14.21 s` live cold-restore TTFT, `96.8%` 6-suite macro-QA retention vs. `Qwen4-35B` at `$0/h` idle), backed by a deferred batch FinOps scheduler and MCP policy control plane (#context { if target() == "html" { link("projects.html")[Full architectures] } else { safe_link("https://theunixroot.dev/html/projects.html", [Architecture & Systems]) } }).

// Professional Experience
== Professional Experience

#role(
  "Senior DevOps Engineer",
  "Plytix",
  "Jan 2025 – Present",
  location: "Málaga, Spain · Remote",
  (
    [Architect and operate production AWS and Kubernetes infrastructure in a 100% Linux environment, ensuring reliable platform operations.],
    [Drive GitOps deployments with Flux CD across Python backend services and serverless AWS Lambda workloads.],
    [Scale and maintain the observability stack (Prometheus, Grafana, Mimir) for cluster health, alerting, and capacity visibility.],
    [Automate operational workflows and infrastructure tooling in Python and Bash to eliminate manual toil.],
  ),
)

#role(
  "DevOps Engineer",
  "Ciklum (Novafori)",
  "Mar 2022 – Dec 2024",
  location: "Remote",
  (
    [Provisioned and standardized AWS infrastructure (ECS, API Gateway, CloudFront, CloudWatch, Lambda) with Terraform, Terragrunt, and Serverless Framework.],
    [Led workload migrations from on-premises and Azure into AWS, modernizing legacy Elastic Beanstalk / ASP.NET services onto ECS and Serverless while planning EKS/AKS adoption.],
    [Implemented monitoring and alerting across services and EC2 fleets with Prometheus, Grafana, and Zabbix.],
    [Engineered CI/CD pipelines and internal automation scripts in Python, PowerShell, and C\#, and mentored teammates on IaC, security baselines, and cloud certifications.],
  ),
)

#role(
  "DevOps Engineer",
  "Technest – Fortris",
  "Dec 2020 – Mar 2022",
  location: "Remote",
  (
    [Built and automated GitLab CI/CD delivery pipelines on Docker Swarm, and architected the migration roadmap to hybrid-cloud Kubernetes (AWS and Azure).],
    [Codified infrastructure with Terraform, automated Swarm node configuration via Ansible, and streamlined operations with Python tooling.],
  ),
)

#role(
  "Middle DevOps Engineer",
  "Ciklum (Dacadoo & Perfect Channel)",
  "Jan 2020 – Dec 2020",
  location: "Málaga / Remote",
  (
    [Operated and deployed applications on managed Kubernetes (AKS & EKS) via GitLab CI/CD and Terraform for Dacadoo (Apr–Dec 2020), and maintained Terraform IaC for Perfect Channel (Jan–Apr 2020).],
    [Partnered with the DevOps Lead to migrate internal operational scripts to serverless Azure Functions and API Management.],
  ),
)

#role(
  "DevOps Engineer",
  "Verisk – Specialty Business Solutions",
  "Jul 2017 – Dec 2019",
  location: "Málaga, Spain",
  (
    [Automated application delivery to AWS (EC2, S3) using Azure DevOps, GitLab, Terraform, Chef, and Octopus Deploy.],
    [Built automated deployment pipelines and spearheaded development of a C\# deployment tool for on-premises customer datacenters.],
  ),
)

// Technical Skills
== Technical Skills

#html_table_wrap(
  table(
    columns: (30%, 70%),
    stroke: (x: none, y: 0.5pt + border-color),
    inset: (x: 5pt, y: 4.5pt),
    fill: (_, row) => if row == 0 { bg-subtle } else { none },
    table.header(
      [*Domain*],
      [*Technologies & Tools*],
    ),
    [*AI Infra, LLM Serving & GPU*], [vLLM (FP8, Multi-LoRA), SGLang, llama.cpp, CUDA C++ (`sm_61`), Quantization (GGUF/PQ2, KL-QAT), MoE Expert Pruning, MLflow 3, Ray Train, MCP, Ollama, ChromaDB, FinOps Batch Scheduling],
    [*Orchestration & GitOps*], [Kubernetes (EKS, AKS, Managed K8s), Flux CD, ArgoCD, Helm, Docker, Docker Swarm, AWS ECS],
    [*Cloud & Serverless*], [AWS (Lambda, API Gateway, CloudFront, CloudWatch, EC2, S3, Elastic Beanstalk), Azure (Functions, API Management), GCP, Cloudflare Workers / Workers AI, Modal, Serverless Framework],
    [*IaC & Configuration*], [Terraform, Terragrunt, Ansible, Chef, Puppet],
    [*Observability*], [Prometheus, Grafana, Mimir, Datadog, ELK Stack, Zabbix],
    [*Scripting & Languages*], [Python, Bash, PowerShell (scripting & automation); C\#, Java, C++, JavaScript, TypeScript],
    [*CI/CD & Source Control*], [GitLab CI/CD, Azure DevOps, Bamboo, Octopus Deploy, Git],
    [*OS, Data & Messaging*], [Linux (100% current production), Windows, PostgreSQL, MS SQL, MongoDB, RabbitMQ],
  )
)

// Education & Continuous Training
== Education & Continuous Training

#block(breakable: false, above: 4pt, below: 8pt)[
  *AI Infrastructure & MLOps — Continuous Training (Ongoing)* \
  Reproducible GPU systems, LLM serving, and MLOps benchmarks: #context { if target() == "html" { link("studies.html")[Studies & Benchmarks] } else { safe_link("https://theunixroot.dev/html/studies.html", [theunixroot.dev/html/studies.html]) } }
]

#block(breakable: false, above: 6pt, below: 8pt)[
  *B.Sc. in Computer Science — University of Málaga (2014 – 2018)* \
  8.5/10 average with 11 merits
]

#block(breakable: false, above: 6pt, below: 0pt)[
  *Continuous Technical Training:* GitOps/ArgoCD · Terraform · AWS Serverless · Puppet
]
