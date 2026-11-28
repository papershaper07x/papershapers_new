import json
import unittest
from dataclasses import replace
from unittest.mock import AsyncMock, patch
import httpx

from backend.app.config import Settings
from backend.app.generation import batches, batch_context, collect
from backend.app.llm_router import LLMRouter, ProviderOutputLimit
from backend.app.llm_budget import BudgetExhaustedError
from backend.app.schemas import StudyPaperRequest
from backend.app.study import _blueprint, _fallback_paper, _generate_practice_batches
from backend.app.board_profiles import slots


class EfficiencyTests(unittest.IsolatedAsyncioTestCase):
    async def test_question_array_is_accepted_only_for_the_generation_contract(self):
        from backend.app.llm_router import _extract_json
        with self.assertRaises(ValueError):
            _extract_json('[{"id":"Q1"}]')
        self.assertEqual(_extract_json('[{"id":"Q1"}]', list_key="questions"), {'questions':[{'id':'Q1'}]})
        self.assertEqual(_extract_json('[{"id":"Q1","valid":true}]', list_key="checks"), {'checks':[{'id':'Q1','valid':True}]})

    async def test_successful_key_is_reused_and_rejected_keys_are_skipped(self):
        router = LLMRouter(replace(Settings.from_env(), provider_order=('gemini',), gemini_api_keys=('good', 'broken'), allow_mock_fallback=False))
        router._request_provider = AsyncMock(return_value='{"ok":true}')
        for _ in range(3):
            await router.generate_json(system='s',prompt='p',fallback={})
        self.assertEqual([call.args[3] for call in router._request_provider.await_args_list], ['good']*3)
        router._key_cursors['gemini']=1
        for status in (404, 401):
            router._key_cursors['gemini']=1
            response=httpx.Response(status,request=httpx.Request('POST','https://example.test'))
            router._request_provider=AsyncMock(side_effect=[httpx.HTTPStatusError('test',request=response.request,response=response),'{"ok":true}'])
            await router.generate_json(system='s',prompt='p',fallback={})
            self.assertEqual(1 in router._disabled_keys['gemini'], status == 401)
        child=router.with_settings(llm_max_output_tokens=1024)
        self.assertIs(child._disabled_keys,router._disabled_keys)

    def test_batches_are_output_aware_and_board_output_groups_remain_bounded(self):
        for grade in ('10', '12'):
            groups = batches(slots(grade), target=3500, max_questions=12)
            self.assertEqual(sum(len(group) for group in groups), 38)
            self.assertLessEqual(len(groups), 6)
        context = 'Chapter: A\n' + 'alpha ' * 3000 + '\nChapter: B\n' + 'beta ' * 3000
        selected = batch_context(context, [{'chapter':'B'}])
        self.assertNotIn('alpha', selected)
        self.assertIn('beta', selected)
        self.assertLessEqual(len(selected), 6500)

    async def test_truncated_batch_splits_and_malformed_question_repairs_only_its_slot(self):
        request = StudyPaperRequest(user_id='test', grade='11', subject='Computer Science', chapters=['CPU'], paper_size='full')
        router = LLMRouter(replace(Settings.from_env(), allow_mock_fallback=False))
        calls = []
        async def generate(**kwargs):
            prompt = json.loads(kwargs['prompt']); calls.append([s['id'] for s in prompt['slots']])
            if len(calls) == 1:
                raise ProviderOutputLimit("Synthetic truncation")
            rows=[]
            for slot in prompt['slots']:
                q={'id':slot['id'], 'text':f"Explain processor operation {slot['id']}.", 'answer_outline':'The CPU executes instructions.'}
                if slot['type']=='mcq':q['options']=['CPU','Keyboard','Mouse','Monitor']
                if slot['type']=='case-study':q['parts']=[{'text':f'Part {i}', 'marks':mark, 'answer_outline':'Worked answer'} for i,mark in enumerate((1,1,2))]
                if len(calls)==2 and slot['id']=='Q2':q['text']=''
                rows.append(q)
            return type('Result', (), {'provider':'groq','value':kwargs['transform']({'questions':rows})})()
        router.generate_json=AsyncMock(side_effect=generate)
        blueprint=_blueprint('full')
        paper,_=await _generate_practice_batches(router,request,blueprint,_fallback_paper(request,blueprint),'CPU source','')
        self.assertEqual(calls[1] + calls[3], calls[0])
        self.assertEqual(calls[2], ['Q2'])
        self.assertEqual(sum('Q1' in call for call in calls[1:]), 1)
        self.assertEqual(len(calls), 6)
        self.assertEqual(paper['generation_metrics']['provider_calls'], len(calls))
        self.assertEqual(len(paper['questions']),31)
        self.assertEqual(sum(q['marks'] for q in paper['questions']),80)

    async def test_scoped_call_limit_cannot_spend_the_global_budget_after_exhaustion(self):
        router=LLMRouter(Settings.from_env()).for_paper(1)
        router.run_budget.used=1
        with patch('backend.app.llm_router.reserve_provider_call') as reserve:
            with self.assertRaises(BudgetExhaustedError):
                await router._request_provider('gemini','system','prompt','test')
            reserve.assert_not_called()
        self.assertIs(router.run_budget,router.with_settings(llm_max_output_tokens=1024).run_budget)
