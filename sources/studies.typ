// AI Infrastructure, GPU Systems & Edge-AI Studies — Juan Pedro Domínguez Berdún
// Compiles to both PDF (docs/studies.pdf) and HTML (html/studies.html)

#let accent = rgb("#1e3a8a")
#let text-main = rgb("#0f172a")
#let text-muted = rgb("#475569")
#let border-color = rgb("#cbd5e1")
#let bg-subtle = rgb("#f8fafc")

#set document(
  title: "Juan Pedro Domínguez Berdún — AI Infrastructure Studies & Benchmarks",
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
        [Juan Pedro Domínguez Berdún — AI Infrastructure Studies & Benchmarks],
        [Page #counter(page).display() of #counter(page).final().first()],
      )
    }
  },
)

#set text(
  font: ("Segoe UI", "Liberation Sans", "DejaVu Sans", "Arial"),
  size: 9.2pt,
  fill: text-main,
  lang: "en",
)

#set par(leading: 0.56em, spacing: 0.78em)

#show heading.where(level: 1): set text(size: 17.5pt, weight: "bold", fill: text-main)
#show heading.where(level: 1): set block(below: 3pt)

#show heading.where(level: 2): it => context {
  if target() == "paged" {
    v(6pt)
    text(size: 10.3pt, weight: "bold", fill: text-main, tracking: 0.5pt, upper(it.body))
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

#let pv(amt) = context {
  if target() == "paged" {
    v(amt)
  }
}

#let html_table_wrap(body) = context {
  if target() == "html" {
    html.elem("div", attrs: (class: "table-wrap"), body)
  } else {
    body
  }
}

#context {
  if target() == "html" {
    html.elem("link", attrs: (rel: "stylesheet", href: "../assets/style.css"))
    html.elem("nav", attrs: (class: "top-nav", "aria-label": "Primary"), [
      #html.elem("div", attrs: (class: "nav-links"), [
        #nav_link("../index.html", [Home], false)
        #nav_link("cv.html", [CV], false)
        #nav_link("projects.html", [Projects], false)
        #nav_link("studies.html", [Studies], true)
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
        #html.elem("a", attrs: (class: "btn-pdf", href: "../docs/studies.pdf", download: ""), [Download PDF])
      ])
    ])
  }
}

#context {
  if target() == "paged" [
    = AI INFRASTRUCTURE, GPU SYSTEMS & EDGE-AI STUDIES
    #v(2pt)
    #text(size: 10.8pt, weight: "bold", fill: accent)[
      Juan Pedro Domínguez Berdún — Research, Benchmarks & Continuous Training
    ]
    #v(2pt)
    #text(size: 8.8pt, fill: text-muted)[
      Lab Repo: #link("https://github.com/TheUnixRoot/AI-infra-study")[github.com/TheUnixRoot/AI-infra-study] |
      #link("mailto:juanpe.domber@theunixroot.dev")[juanpe.domber\@theunixroot.dev] |
      #link("https://www.linkedin.com/in/juanpedomber")[linkedin.com/in/juanpedomber] |
      #link("https://github.com/TheUnixRoot")[github.com/TheUnixRoot] |
      #link("https://huggingface.co/Theunixroot")[huggingface.co/Theunixroot]
    ]
    #v(3pt)
    #line(length: 100%, stroke: 1.4pt + text-main)
  ] else {
    html.elem("header", attrs: (class: "doc-header"), [
      = AI INFRASTRUCTURE, GPU SYSTEMS & EDGE-AI STUDIES
      #html.elem("p", attrs: (class: "subtitle"), [Juan Pedro Domínguez Berdún — Research, Benchmarks & Continuous Training])
      #html.elem("p", attrs: (class: "meta"), [
        Lab Repo: #link("https://github.com/TheUnixRoot/AI-infra-study")[github.com/TheUnixRoot/AI-infra-study] ·
        #link("mailto:juanpe.domber@theunixroot.dev")[juanpe.domber\@theunixroot.dev] ·
        #link("https://www.linkedin.com/in/juanpedomber")[LinkedIn] ·
        #link("https://github.com/TheUnixRoot")[GitHub] ·
        #link("https://huggingface.co/Theunixroot")[Hugging Face]
      ])
    ])
  }
}

== AI Infrastructure & Agentic MLOps Study Program (Ongoing)
Self-directed, Master's-level technical curriculum and reproducible GPU/edge benchmarking lab built with Typst, Docker (CUDA 12.6), and an automated hardware-in-the-loop verification harness — repository at #link("https://github.com/TheUnixRoot/AI-infra-study")[github.com/TheUnixRoot/AI-infra-study].

- *M0–M1 — Systems Foundations & LLM Serving Internals*: Linux/SRE & Docker fire drills, GPU roofline & memory-stride analysis, KV-cache arithmetic (GQA vs. DeepSeek MLA).
- *M2 — AI Infrastructure & GPU Systems*: CUDA C++ (GEMM tiling, coalescing, warp shuffles, online softmax), Nsight Systems (`nsys`) profiling, vLLM vs. SGLang, NCCL distributed parallelism, Kubernetes GPU scheduling (`kind` + KWOK + Kueue + DCGM), Slurm, and self-service ML platform (`FastAPI` + SDK + `torchrun` + Ray Train).
- *M3 — Enterprise MLOps & Agentic Platform*: Databricks Mosaic AI, MLflow 3, Unity Catalog, agentic evaluations (`mlflow.genai.evaluate`), RAG health, OpenTelemetry/FinOps, K8s serving (Seldon/Knative, Istio, ArgoCD, Crossplane), and multi-region SRE SLOs.
- *M4 — Edge-AI Sub-2-Bit, KL-QAT & MoE Pruning*: Extreme quantization (`PQ2_0`, `TQ1_0`, `PTQ1_0`), Hadamard (FWHT) & GPTQ, H100 `AdamW8bit` KL-QAT, streaming MoE expert pruning & healing (`Qwen4-35B -> 9B`), `Gemma 4 26B-A4B` pruning validation, custom CUDA `sm_61` `__dp4a` kernels, and \<8W edge serving.
- *M5 — System Design Practicum*: Production designs for multi-tenant LLM serving, GPU cluster schedulers, GPU auto-remediation, distributed checkpoints, and self-service training platforms.

== Measured Hardware-in-the-Loop & H100 Benchmarks

#html_table_wrap(
  table(
    columns: (24%, 44%, 32%),
    stroke: (x: none, y: 0.5pt + border-color),
    inset: (x: 6pt, y: 4.5pt),
    fill: (_, row) => if row == 0 { bg-subtle } else { none },
    table.header(
      [*Experiment*],
      [*Focus & Engineering*],
      [*Measured Result*],
    ),
    [*`b1_1_strides`*], [Tensor memory layout, `.contiguous()` vs `clone()`], [`91.8 GB/s` (`clone`) vs `33.4 GB/s`],
    [*`b1_2_cuda_gemm`*], [Shared-memory tiled CUDA GEMM & online softmax], [`281 GFLOP/s` (`11.7x` vs naive)],
    [*`b1_3_profiling`*], [Nsight Systems (`nsys`) H2D transfer optimization], [`2.08x` speedup via `pin_memory`],
    [*`b3_1_klqat_4b`*], [`Qwen3.5-4B` H100 KL-QAT (`PQ2_0`, 400 steps)], [`PPL 16.53` (`-49.5%`), `1093 MiB`, `27.9 tok/s`],
    [*`b3_2_gemma4_klqat`*], [`Gemma 4 E2B` H100 KL-QAT (`PQ2_0`, 300 steps)], [`KLD 1.11 -> 0.81`, `31.3 tok/s`, `1499 MiB`],
    [*`b3_3_qwen35_4b_mix`*], [Hardware-in-the-loop mixed-precision + MTP], [`21.85 tok/s`, `1448 MiB` weights, `PPL 15.79`],
    [*`b3_4_qwen4_9b_moe`*], [`Qwen4-35B->9B` MoE surgery (`256->48`) + H100 heal], [`PPL 20.77 -> 10.30`, `5.23 GiB Q4_K_M`, `0` loops],
    [*`b3_4_pq2_mtp_ncols24`*], [Custom CUDA `sm_61` `PQ2_0 + Q8_1 __dp4a` kernels], [`49.25 tok/s` (`+53.4%`), `67.82 tok/s` MTP],
    [*`b5_6_ml_platform_lab`*], [Self-service ML platform (`torchrun` + Ray Train)], [`60/60` fault-tolerance tests passing],
  )
)

*Published Artifacts*: #link("https://huggingface.co/Theunixroot/Qwen4-9B-A3B")[`Qwen4-9B-A3B`] · #link("https://huggingface.co/Theunixroot/Qwen3.5-4B-KLQAT-PQ2_0")[`Qwen3.5-4B-KLQAT-PQ2_0`] · #link("https://huggingface.co/Theunixroot/Gemma-4-E2B-KLQAT-PQ2_0")[`Gemma-4-E2B-KLQAT-PQ2_0`] · #link("https://huggingface.co/Theunixroot/Qwen3.5-4B-Exp007-GTX1050-GGUF")[`Qwen3.5-4B-Exp007-GTX1050-GGUF`] · #link("https://github.com/TheUnixRoot/llama.cpp")[`TheUnixRoot/llama.cpp`] (CUDA `sm_61` fork).

== Formal Education & Technical Training

*B.Sc. in Computer Science — University of Málaga* (2014 – 2018) \
8.5/10 average with 11 merits · Heterogeneous parallel scheduling research continued in #link("https://logfit.theunixroot.dev/")[`Logfit`] (#link("https://github.com/TheUnixRoot/Logfit")[GitHub], C++17 / Intel oneTBB / SYCL / OpenCL).

#pv(2pt)
*Continuous Technical Training:* GitOps/ArgoCD · Terraform · AWS Serverless · Puppet
