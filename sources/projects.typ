// AI Infrastructure & MLOps Engineering Portfolio — Juan Pedro Domínguez Berdún
// Compiles to both PDF (docs/projects.pdf) and HTML (html/projects.html)

#let accent = rgb("#1e3a8a")
#let text-main = rgb("#0f172a")
#let text-muted = rgb("#475569")
#let border-color = rgb("#cbd5e1")
#let bg-subtle = rgb("#f8fafc")

#set document(
  title: "Juan Pedro Domínguez Berdún — AI Infrastructure & MLOps Portfolio",
  author: "Juan Pedro Domínguez Berdún",
)

#set page(
  paper: "a4",
  margin: (top: 16mm, bottom: 16mm, left: 16mm, right: 16mm),
  footer: context {
    if target() == "paged" {
      set text(size: 8.2pt, fill: text-muted)
      line(length: 100%, stroke: 0.5pt + border-color)
      v(3pt)
      grid(
        columns: (1fr, auto),
        [Juan Pedro Domínguez Berdún — AI Infrastructure & MLOps Portfolio],
        [Page #counter(page).display() of #counter(page).final().first()],
      )
    }
  },
)

#set text(
  font: ("Segoe UI", "Liberation Sans", "DejaVu Sans", "Arial"),
  size: 9.4pt,
  fill: text-main,
  lang: "en",
)

#set par(leading: 0.6em, spacing: 0.85em)

#show heading.where(level: 1): set text(size: 18pt, weight: "bold", fill: text-main)
#show heading.where(level: 1): set block(below: 3pt)

#show heading.where(level: 2): it => context {
  if target() == "paged" {
    v(7pt)
    text(size: 10.5pt, weight: "bold", fill: text-main, tracking: 0.5pt, upper(it.body))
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

#let project(name, scope, stack, url: none, url-html: none, url-label: none, bullets) = context {
  let resolved-url = if target() == "html" and url-html != none { url-html } else { url }
  if target() == "paged" {
    block(breakable: false)[
      #if resolved-url != none [
        *#name* — #link(resolved-url)[#if url-label != none { url-label } else { resolved-url }] #text(size: 8.6pt, fill: text-muted)[(#scope)]
      ] else [
        *#name* #text(size: 8.6pt, fill: text-muted)[(#scope)]
      ]
      \ #text(size: 8.8pt, fill: accent, weight: "semibold")[#stack]
      #v(2pt)
      #list(indent: 4pt, body-indent: 6pt, ..bullets)
    ]
    v(5pt)
  } else {
    html.elem("article", attrs: (class: "project-card"), [
      #html.elem("div", attrs: (class: "project-header"), [
        #html.elem("div", attrs: (class: "project-title-row"), [
          #html.elem("h4", attrs: (class: "project-title"), [#name])
          #html.elem("span", attrs: (class: "scope-badge"), [#scope])
        ])
        #if resolved-url != none {
          html.elem("a", attrs: (class: "project-link", href: resolved-url), [
            #if url-label != none { url-label } else { resolved-url } #if url-html != none { "→" } else { "↗" }
          ])
        }
      ])
      #html.elem("div", attrs: (class: "tech-stack"), {
        for tech in stack.split(" · ") {
          html.elem("span", attrs: (class: "tech-pill"), [#tech])
        }
      })
      #list(..bullets)
    ])
  }
}

#context {
  if target() == "html" {
    html.elem("link", attrs: (rel: "stylesheet", href: "../assets/style.css"))
    html.elem("nav", attrs: (class: "top-nav", "aria-label": "Primary"), [
      #html.elem("div", attrs: (class: "nav-links"), [
        #nav_link("../index.html", [Home], false)
        #nav_link("cv.html", [CV], false)
        #nav_link("projects.html", [Projects], true)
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
        #html.elem("a", attrs: (class: "btn-pdf", href: "../docs/projects.pdf", download: ""), [Download PDF])
      ])
    ])
  }
}

#context {
  if target() == "paged" [
    = AI INFRASTRUCTURE & MLOPS PORTFOLIO
    #v(2pt)
    #text(size: 10.8pt, weight: "bold", fill: accent)[
      Juan Pedro Domínguez Berdún — AI Serving, Agentic Orchestration & GPU Optimization
    ]
    #v(2pt)
    #text(size: 8.8pt, fill: text-muted)[
      Málaga, Spain (Remote · EU) |
      #link("mailto:juanpe.domber@theunixroot.dev")[juanpe.domber\@theunixroot.dev] |
      #link("https://www.linkedin.com/in/juanpedomber")[linkedin.com/in/juanpedomber] |
      #link("https://github.com/TheUnixRoot")[github.com/TheUnixRoot] |
      #link("https://huggingface.co/Theunixroot")[huggingface.co/Theunixroot]
    ]
    #v(3pt)
    #line(length: 100%, stroke: 1.4pt + text-main)
  ] else {
    html.elem("header", attrs: (class: "doc-header"), [
      = AI INFRASTRUCTURE & MLOPS PORTFOLIO
      #html.elem("p", attrs: (class: "subtitle"), [Juan Pedro Domínguez Berdún — AI Serving, Agentic Orchestration & GPU Optimization])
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

Building on 9+ years of Cloud-Native DevOps & Platform Engineering (Kubernetes, AWS, Terraform, GitOps, Observability, 100% Linux), my current engineering work focuses on *AI Infrastructure and MLOps*: serving multi-domain AI gateways, orchestrating cost-bounded agentic pipelines, and optimizing LLM inference on constrained GPU hardware.

== 1. AI Serving, Routing & Cost-Control Infrastructure

#project(
  "Multi-Domain MoE Inference Gateway",
  "Live Platform · Core in Private Repository",
  "OpenAI-Compatible Gateway · Cloudflare Workers · Modal vLLM (FP8 / Multi-LoRA) · GPU Snapshots · Privacy-by-Design",
  url: "https://moe.theunixroot.dev/",
  url-label: "moe.theunixroot.dev",
  (
    [Designed and operate an OpenAI-compatible Cloudflare Worker gateway enforcing zero-retention PII sanitization, multi-tenant isolation, unified metering, and tiered domain routing across self-hosted `vLLM` (`Qwen3.5-4B` `FP8`, `--max-loras 4`, `8K` context) with `4 ms` Workers AI failover.],
    [Provisioned scale-to-zero `1× NVIDIA L4` serving (`$0.74/h` active, `$0/h` idle at `Tasks=0`) using Modal GPU Memory Snapshots: `1.12 s` server-side / `20.54 s` client-mean restore (`13.63x` vs. `280.35 s` cold start, `$0.0042/wake`), `14.21 s` live cold-restore TTFT (`130 ms` edge wake), `5.45 GiB` model load (`8.64 s`), and `12.69 GiB` free KV-cache (`218,453` tokens, `26.67x` concurrency at `8K`).],
    [Gated `Sequence-SFT` vs. `Top-64 KL` distillation (retaining `Sequence-SFT` after KL trailed `-5.49 pp` OOD on HumanEval) via `gpt-oss-120b` LLM-as-judge evaluation: locked production to `2/8` LoRAs (Finance, Science) while routing unselected domains such as Coding and Nutrition (`-3.57 pp` strict gate) to base weights, achieving `66.45%` across 6 macro-QA suites (`96.8%` retention vs. `Qwen4-35B` at `68.65%`, `+32.13 pp` vs. pruned `Qwen4-20B` at `34.32%`, `0.0000` repetition-4 rate).],
  ),
)

#project(
  "Deferred Batch Inference & FinOps Scheduler",
  "Production System · Private Repository",
  "TypeScript · Docker · Batch Inference Orchestration · FinOps Budget Controls · GDPR Governance",
  (
    [Architected an asynchronous inference scheduler that decouples non-urgent agentic and batch workloads from real-time serving to reduce compute spend.],
    [Coordinates execution across multiple inference backends (off-peak open-weight queues and managed batch APIs) with strict pre-execution budget reservation, rate-limit backoff, and idempotent state reconciliation.],
    [Provides encrypted transient queueing, configurable data-privacy enforcement prior to model dispatch, and automated integration with Git-based engineering workflows.],
  ),
)

#project(
  "Agentic Orchestration & MCP Tooling Platform",
  "Internal Platform · Private Repository",
  "Model Context Protocol (MCP) · Schema-Validated Tooling · Deterministic Policy Guardrails",
  (
    [Built a standardized MCP control plane and CLI layer enabling autonomous coding and automation agents to interact safely with production web, analytics, and publishing infrastructure.],
    [Separates probabilistic agent reasoning from deterministic policy guardrails (unit-economics validation, safety/compliance checks, and strict schema enforcement) before task dispatch.],
    [Automates end-to-end content, evaluation, and deployment workflows backed by batch inference pipelines and edge object storage.],
  ),
)

== 2. GPU Optimization, Quantization & ML Platform Labs

#project(
  "llama.cpp — CUDA sm_61 Sub-2-Bit Kernels (PQ2_0 / __dp4a)",
  "Public Repository",
  "CUDA C++ · Pascal sm_61 (GTX 1050) · PQ2_0 / __dp4a · MTP Kernels",
  url: "https://github.com/TheUnixRoot/llama.cpp",
  url-label: "github.com/TheUnixRoot/llama.cpp",
  (
    [Custom `llama.cpp` fork (`prism` branch) hosting low-level CUDA kernel optimizations targeting NVIDIA Pascal (`sm_61`, GTX 1050 2 GB).],
    [Engineered `+53.4%` decode throughput (`49.25 tok/s` and `67.82 tok/s` with MTP) on `PQ2_0 + Q8_1 __dp4a` kernels, validated through an automated verification and benchmark harness.],
  ),
)

#project(
  "AI Infrastructure & MLOps Lab — Studies & Benchmarks",
  "English Portal & Public Repo",
  "CUDA C++ · Nsight Systems · vLLM / SGLang · Kubernetes GPU · H100 KL-QAT · Ray Train",
  url: "https://theunixroot.dev/html/studies.html",
  url-html: "studies.html",
  url-label: "Studies & Benchmarks",
  (
    [Reproducible AI infrastructure lab bridging low-level GPU kernel engineering (`sm_61` tiled GEMM, online softmax, sub-2-bit quantized dot-product kernels, `nsys` profiling) with production LLM serving (`vLLM`, `SGLang`, KV-cache capacity modeling).],
    [Automates ephemeral cloud GPU runs on Scaleway `H100` via Terraform workspaces, `AdamW8bit` KL-QAT training, `64 MiB` multipart object-storage staging, and SHA-256-verified Hugging Face publication.],
    [Implements a self-service ML platform prototype (`FastAPI` + SDK, Ray Train fault-tolerance recovery), Kubernetes GPU scheduling (`KWOK`, `Kueue`, `DCGM`, `ArgoCD`), and an automated hardware-in-the-loop verification harness (#link("https://github.com/TheUnixRoot/AI-infra-study")[github.com/TheUnixRoot/AI-infra-study]).],
  ),
)

#project(
  "Qwen4-9B-A3B — MoE Weight Surgery & H100 Healing",
  "Public Artifact on Hugging Face",
  "HTTP Range Tensor Streaming · MoE Expert Pruning (256→48) · H100 LoRA/PLE Healing · Q4_K_M",
  url: "https://huggingface.co/Theunixroot/Qwen4-9B-A3B",
  url-label: "huggingface.co/Theunixroot/Qwen4-9B-A3B",
  (
    [Compressed `Qwen4-35B-A3B` (`113.6 GB`) into a standalone `9.00B` model (`17.99 GB` BF16, `5.23 GiB` `Q4_K_M`) via bit-exact HTTP Range tensor slicing (`256 -> 48` routed experts/layer) and PLE n-gram table compaction without downloading the full checkpoint.],
    [Followed up unhealed baselines (`v1`/`v2`) with Level-1 healing on `1× H100 PCIe` (`712M` trainable parameters, `13.1M` tokens, `~4.6 EUR`), dropping base8 PPL `20.77 -> 10.30` (`1.49x` teacher) and OOD PPL `32.97 -> 14.58` with `0` generation loops.],
    [Extended the pruning pipeline (`b3.8`) to `Gemma 4 26B-A4B` (`128 -> 37` and `24` experts/layer), validating offline `llama.cpp` parity (`0.9999995` cosine similarity) before closing the line after Phase 0 diagnostics without running healing.],
  ),
)

#project(
  "KL-QAT & Mixed-Precision Sub-2-Bit GGUF Models (2 GB VRAM)",
  "Public Artifacts on Hugging Face",
  "KL-QAT (AdamW8bit · H100) · PQ2_0 · Speculative Decoding (MTP) · Pascal sm_61",
  url: "https://huggingface.co/Theunixroot/Qwen3.5-4B-KLQAT-PQ2_0",
  url-label: "huggingface.co/Theunixroot/Qwen3.5-4B-KLQAT-PQ2_0",
  (
    [*Qwen3.5-4B-KLQAT-PQ2_0*: 400-step KL-QAT on H100 cutting KLD `1.436 -> 0.8068` and PPL `32.73 -> 16.53` vs untrained PTQ (`1093.4 MiB` GGUF weights, `27.85 tok/s` `tg128`, `256.11 tok/s` `pp512`, `1737 MiB` peak VRAM on GTX 1050).],
    [*Gemma-4-E2B-KLQAT-PQ2_0* (#link("https://huggingface.co/Theunixroot/Gemma-4-E2B-KLQAT-PQ2_0")[huggingface.co/Theunixroot/Gemma-4-E2B-KLQAT-PQ2_0]): 300-step KL-QAT lowering KLD `1.106 -> 0.8066` (`2681.5 MiB` GGUF weights, `31.32 tok/s` `tg128`, `1499 MiB` delta VRAM).],
    [*Qwen3.5-4B-Exp007-GTX1050-GGUF* (#link("https://huggingface.co/Theunixroot/Qwen3.5-4B-Exp007-GTX1050-GGUF")[huggingface.co/Theunixroot/Qwen3.5-4B-Exp007-GTX1050-GGUF]): imatrix mixed-precision 2-bit + MTP speculative decoding (`1448 MiB` GGUF weights, `21.85 tok/s`, PPL `15.79`).],
  ),
)

#project(
  "LogFit — Heterogeneous Parallel Compute Scheduler",
  "Monograph & Public Repository",
  "C++17 · Intel oneTBB · oneAPI / SYCL · OpenCL · Dynamic Load Balancing",
  url: "https://logfit.theunixroot.dev/",
  url-label: "logfit.theunixroot.dev",
  (
    [Dynamic parallel runtime scheduler (`LogFitEngine`, `GraphScheduler`, `PipelineScheduler`) balancing compute-graph and pipeline execution across heterogeneous CPU and GPU/accelerator backends (source: #link("https://github.com/TheUnixRoot/Logfit")[github.com/TheUnixRoot/Logfit]).],
  ),
)

== 3. AI-Powered Production Workloads, RAG & Edge Inference

#project(
  "Production AI & Edge Serving Workloads",
  "Live Services · Private Repositories",
  "Serverless Edge Inference · Automated AI Content Pipelines · On-Device & Cloud AI",
  (
    [*AppleCoach* (#link("https://applecoach.app")[applecoach.app]): Live AI coaching application backed by automated batch-inference pipelines, schema-validated content generation, and edge static delivery.],
    [*Exercise Motion API* (#link("https://b2bmodels-api.juanpe-domber.workers.dev")[b2bmodels-api.juanpe-domber.workers.dev]): Low-latency edge API serving licensed 3D biomechanics and motion assets on serverless worker infrastructure.],
  ),
)

#project(
  "RAG & On-Device Inference Pipelines",
  "Public & Prototype Systems",
  "Ollama · ChromaDB · Cloudflare Workers AI · AWS Serverless · Android C++ JNI",
  (
    [*ChefBot* (#link("https://github.com/TheUnixRoot/chefbot")[github.com/TheUnixRoot/chefbot]): Self-hosted local RAG pipeline combining Ollama local LLMs, ChromaDB vector retrieval, and schema-constrained JSON validation.],
    [*Serverless RAG & On-Device STT*: Document-ingestion RAG services on Cloudflare Workers AI and AWS Lambda, plus offline on-device mobile speech-to-text inference via C++ JNI.],
  ),
)
